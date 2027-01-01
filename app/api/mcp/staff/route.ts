import { NextResponse } from "next/server";
import {
  authenticateStaffMcpRequest,
  type StaffMcpActor,
} from "@/lib/mcp-staff-auth";
import {
  callStaffMcpTool,
  getAuthorizedStaffTools,
  STAFF_MCP_SERVER_INFO,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "@/lib/mcp-staff-server";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 128 * 1024;
const MAX_BATCH_SIZE = 10;

const PRIVATE_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function jsonRpcError(
  id: string | number | null | undefined,
  code: number,
  message: string
) {
  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  };
}

function jsonRpcResult(
  id: string | number | null | undefined,
  result: unknown
) {
  return {
    jsonrpc: "2.0",
    id: id ?? null,
    result,
  };
}

function authFailureResponse(auth: {
  status: 401 | 429;
  error: string;
  retryAfterSeconds?: number;
}) {
  const headers: Record<string, string> = {
    ...PRIVATE_SECURITY_HEADERS,
    "WWW-Authenticate": 'Bearer realm="Mister Hair Staff MCP"',
  };
  if (auth.retryAfterSeconds) {
    headers["Retry-After"] = String(auth.retryAfterSeconds);
  }
  return NextResponse.json({ error: auth.error }, { status: auth.status, headers });
}

async function handleSingleStaffRpc(
  actor: StaffMcpActor,
  msg: JsonRpcRequest
): Promise<Record<string, unknown> | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || !msg.method) {
    return jsonRpcError(msg?.id, -32600, "Invalid JSON-RPC 2.0 request.");
  }

  const hasId = msg.id !== undefined && msg.id !== null;
  const method = msg.method;
  const params =
    msg.params && typeof msg.params === "object" ? msg.params : {};

  if (
    method === "notifications/initialized" ||
    method.startsWith("notifications/")
  ) {
    return null;
  }

  switch (method) {
    case "initialize": {
      const requestedVersion =
        typeof params.protocolVersion === "string"
          ? params.protocolVersion
          : "";
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(
        requestedVersion as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number]
      )
        ? requestedVersion
        : SUPPORTED_PROTOCOL_VERSIONS[0];

      return jsonRpcResult(msg.id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: STAFF_MCP_SERVER_INFO,
        instructions:
          "Authenticated Private Staff MCP server for Mister Hair Clinic. Every action is permission-checked, branch-scoped, non-destructive, and logged to AuditLog. Never fabricate patient records.",
      });
    }

    case "ping": {
      return jsonRpcResult(msg.id, {});
    }

    case "tools/list": {
      return jsonRpcResult(msg.id, {
        tools: getAuthorizedStaffTools(actor),
      });
    }

    case "tools/call": {
      const toolName =
        typeof params.name === "string" ? params.name.trim() : "";
      if (!toolName) {
        return jsonRpcError(msg.id, -32602, "Tool name is required.");
      }
      const outcome = await callStaffMcpTool(actor, toolName, params.arguments);
      if (!outcome.authorized) {
        return jsonRpcError(msg.id, -32003, outcome.error);
      }
      return jsonRpcResult(msg.id, outcome.result);
    }

    case "resources/list": {
      return jsonRpcResult(msg.id, { resources: [] });
    }

    default: {
      if (!hasId) return null;
      return jsonRpcError(msg.id, -32601, `Method not found: ${method}`);
    }
  }
}

export async function GET(req: Request) {
  const auth = await authenticateStaffMcpRequest(req);
  if (!auth.ok) {
    return authFailureResponse(auth);
  }

  const tools = getAuthorizedStaffTools(auth.actor);
  return NextResponse.json(
    {
      ok: true,
      server: STAFF_MCP_SERVER_INFO,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0 via POST)",
      protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
      authenticatedAs: {
        name: auth.actor.userName,
        email: auth.actor.userEmail,
        roles: auth.actor.roles,
        tokenPrefix: auth.actor.tokenPrefix,
        effectivePermissions: Array.from(auth.actor.effectivePermissions).sort(),
      },
      tools: tools.map((t) => ({ name: t.name, description: t.description })),
    },
    { status: 200, headers: PRIVATE_SECURITY_HEADERS }
  );
}

export async function POST(req: Request) {
  const auth = await authenticateStaffMcpRequest(req);
  if (!auth.ok) {
    return authFailureResponse(auth);
  }

  const contentLength = Number.parseInt(
    req.headers.get("content-length") || "0",
    10
  );
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      jsonRpcError(null, -32600, "Payload too large (max 128 KB)."),
      { status: 413, headers: PRIVATE_SECURITY_HEADERS }
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      jsonRpcError(null, -32700, "Failed to read request body."),
      { status: 400, headers: PRIVATE_SECURITY_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      jsonRpcError(null, -32600, "Payload too large (max 128 KB)."),
      { status: 413, headers: PRIVATE_SECURITY_HEADERS }
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      jsonRpcError(null, -32700, "Parse error: expected valid JSON body."),
      { status: 400, headers: PRIVATE_SECURITY_HEADERS }
    );
  }

  try {
    if (Array.isArray(payload)) {
      if (payload.length === 0 || payload.length > MAX_BATCH_SIZE) {
        return NextResponse.json(
          jsonRpcError(
            null,
            -32600,
            `Batch size must be between 1 and ${MAX_BATCH_SIZE}.`
          ),
          { status: 400, headers: PRIVATE_SECURITY_HEADERS }
        );
      }

      const responses = (
        await Promise.all(
          payload.map((item) =>
            handleSingleStaffRpc(auth.actor, item as JsonRpcRequest)
          )
        )
      ).filter((item): item is Record<string, unknown> => item !== null);

      if (responses.length === 0) {
        return new NextResponse(null, {
          status: 202,
          headers: PRIVATE_SECURITY_HEADERS,
        });
      }
      return NextResponse.json(responses, {
        status: 200,
        headers: PRIVATE_SECURITY_HEADERS,
      });
    }

    const result = await handleSingleStaffRpc(
      auth.actor,
      payload as JsonRpcRequest
    );
    if (result === null) {
      return new NextResponse(null, {
        status: 202,
        headers: PRIVATE_SECURITY_HEADERS,
      });
    }

    return NextResponse.json(result, {
      status: 200,
      headers: {
        ...PRIVATE_SECURITY_HEADERS,
        "MCP-Protocol-Version": SUPPORTED_PROTOCOL_VERSIONS[0],
      },
    });
  } catch (err) {
    console.error("[POST /api/mcp/staff]", err);
    return NextResponse.json(
      jsonRpcError(null, -32603, "Internal server error."),
      { status: 500, headers: PRIVATE_SECURITY_HEADERS }
    );
  }
}
