import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/lib/auth";
import { getCurrentAdmin, writeAuditLog } from "@/lib/rbac";

export async function POST() {
  const admin = await getCurrentAdmin().catch(() => null);
  await clearAdminSessionCookie();
  if (admin) {
    await writeAuditLog({
      userId: admin.id,
      action: "AUTH_LOGOUT",
      entityType: "User",
      entityId: admin.id,
      summary: `Signed out (${admin.email})`,
    });
  }
  return NextResponse.json({ ok: true });
}
