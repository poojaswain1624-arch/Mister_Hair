import { NextResponse } from "next/server";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/rbac";
import { listAdminAuditLogs } from "@/lib/user-service";

export async function GET(req: Request) {
  try {
    await requireAdminApi("audit:read");
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const entityType = searchParams.get("entityType") ?? "ALL";
    const limitParam = Number.parseInt(searchParams.get("limit") ?? "150", 10);

    const logs = await listAdminAuditLogs({
      q,
      entityType,
      limit: Number.isFinite(limitParam) ? limitParam : 150,
    });
    return NextResponse.json({ logs });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/audit-logs",
      "Failed to load audit logs."
    );
  }
}
