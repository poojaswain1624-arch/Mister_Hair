import { NextResponse } from "next/server";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import {
  ALLOWED_MCP_SCOPE_SET,
  createMcpAccessToken,
  extractClientIp,
  listMcpAccessTokens,
  revokeMcpAccessToken,
} from "@/lib/mcp-staff-auth";
import { requireAdminApi } from "@/lib/rbac";

const createTokenSchema = z.object({
  name: z.string().trim().min(3, "Token label must be at least 3 characters.").max(80),
  userId: z.string().trim().min(1, "Select a staff account."),
  allowedScopes: z
    .array(z.string())
    .min(1, "Select at least one MCP scope.")
    .refine(
      (scopes) => scopes.every((s) => ALLOWED_MCP_SCOPE_SET.has(s)),
      "One or more selected MCP scopes are invalid."
    ),
  expiresInDays: z.coerce.number().int().min(1).max(365).default(90),
});

const revokeTokenSchema = z.object({
  id: z.string().trim().min(1, "Token id is required."),
});

export async function GET() {
  try {
    await requireAdminApi("users:manage");
    const tokens = await listMcpAccessTokens();
    return NextResponse.json({ tokens });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/mcp-tokens",
      "Failed to load Staff MCP tokens."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("users:manage");
    const body = await req.json();
    const parsed = createTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid MCP token request." },
        { status: 400 }
      );
    }

    const result = await createMcpAccessToken(
      parsed.data,
      admin.id,
      extractClientIp(req)
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/mcp-tokens",
      "Failed to create Staff MCP token."
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("users:manage");
    const body = await req.json();
    const parsed = revokeTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Token id is required." },
        { status: 400 }
      );
    }

    const token = await revokeMcpAccessToken(
      parsed.data.id,
      admin.id,
      extractClientIp(req)
    );
    return NextResponse.json({ token });
  } catch (err) {
    return handleAdminApiError(
      err,
      "DELETE /api/admin/mcp-tokens",
      "Failed to revoke Staff MCP token."
    );
  }
}
