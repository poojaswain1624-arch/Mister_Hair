import { NextResponse } from "next/server";
import { siteData } from "@/data/site";
import { buildLlmsTxtContent } from "@/lib/llms";
import {
  callMcpTool,
  MCP_SERVER_INFO,
  MCP_TOOLS,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "@/lib/mcp-server";

export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
  "X-Robots-Tag": "noindex",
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

async function handleSingleRpc(
  msg: JsonRpcRequest
): Promise<Record<string, unknown> | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || !msg.method) {
    return jsonRpcError(msg?.id, -32600, "Invalid JSON-RPC 2.0 request.");
  }

  const hasId = msg.id !== undefined && msg.id !== null;
  const method = msg.method;
  const params =
    msg.params && typeof msg.params === "object" ? msg.params : {};

  if (method === "notifications/initialized" || method.startsWith("notifications/")) {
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
        serverInfo: MCP_SERVER_INFO,
        instructions:
          "Read-only MCP server for Mister Hair Clinic (https://misterhair.in). Use tools to look up treatments, doctors, clinic branches, pricing, results, testimonials, blog guides, and consultation booking details.",
      });
    }

    case "ping": {
      return jsonRpcResult(msg.id, {});
    }

    case "tools/list": {
      return jsonRpcResult(msg.id, { tools: MCP_TOOLS });
    }

    case "tools/call": {
      const toolName =
        typeof params.name === "string" ? params.name.trim() : "";
      if (!toolName) {
        return jsonRpcError(msg.id, -32602, "Tool name is required.");
      }
      const result = await callMcpTool(toolName, params.arguments);
      return jsonRpcResult(msg.id, result);
    }

    case "resources/list": {
      const base = siteData.brand.domain.replace(/\/$/, "");
      return jsonRpcResult(msg.id, {
        resources: [
          {
            uri: `${base}/llms.txt`,
            name: "Mister Hair llms.txt",
            description:
              "Live Markdown index of Mister Hair treatments, doctors, branches, pricing, and blog articles.",
            mimeType: "text/plain",
          },
        ],
      });
    }

    case "resources/read": {
      const uri = typeof params.uri === "string" ? params.uri : "";
      const base = siteData.brand.domain.replace(/\/$/, "");
      if (uri === `${base}/llms.txt` || uri === "misterhair://llms.txt") {
        const { markdown } = await buildLlmsTxtContent();
        return jsonRpcResult(msg.id, {
          contents: [
            {
              uri,
              mimeType: "text/plain",
              text: markdown,
            },
          ],
        });
      }
      return jsonRpcError(msg.id, -32602, `Unknown resource URI: ${uri}`);
    }

    default: {
      if (!hasId) return null;
      return jsonRpcError(msg.id, -32601, `Method not found: ${method}`);
    }
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  const accept = (req.headers.get("accept") || "").toLowerCase();
  if (
    accept.includes("text/event-stream") &&
    !accept.includes("application/json") &&
    !accept.includes("text/html") &&
    !accept.includes("*/*")
  ) {
    return NextResponse.json(
      { error: "SSE stream is not offered on GET. Use POST /api/mcp with JSON-RPC 2.0." },
      {
        status: 405,
        headers: { ...CORS_HEADERS, Allow: "POST, GET, OPTIONS" },
      }
    );
  }

  const base = siteData.brand.domain.replace(/\/$/, "");
  return NextResponse.json(
    {
      ok: true,
      server: MCP_SERVER_INFO,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0 via POST)",
      protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
      endpoint: `${base}/api/mcp`,
      llmsTxt: `${base}/llms.txt`,
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    },
    { status: 200, headers: CORS_HEADERS }
  );
}

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      jsonRpcError(null, -32700, "Parse error: expected valid JSON body."),
      { status: 400, headers: CORS_HEADERS }
    );
  }

  try {
    if (Array.isArray(payload)) {
      const responses = (
        await Promise.all(payload.map((item) => handleSingleRpc(item as JsonRpcRequest)))
      ).filter((item): item is Record<string, unknown> => item !== null);

      if (responses.length === 0) {
        return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
      }
      return NextResponse.json(responses, { status: 200, headers: CORS_HEADERS });
    }

    const result = await handleSingleRpc(payload as JsonRpcRequest);
    if (result === null) {
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }

    return NextResponse.json(result, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "MCP-Protocol-Version": SUPPORTED_PROTOCOL_VERSIONS[0],
      },
    });
  } catch (err) {
    console.error("[POST /api/mcp]", err);
    return NextResponse.json(
      jsonRpcError(null, -32603, "Internal server error."),
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
