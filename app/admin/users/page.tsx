import { redirect } from "next/navigation";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { UsersAndAuditManager } from "@/components/admin/UsersAndAuditManager";
import { listMcpAccessTokens } from "@/lib/mcp-staff-auth";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import {
  listAdminAuditLogs,
  listAdminUsers,
  listRolesWithPermissions,
} from "@/lib/user-service";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const admin = await requireAdminPage();
  const canManageUsers = hasPermission(admin, "users:manage");
  const canReadAudit = hasPermission(admin, "audit:read");

  if (!canManageUsers && !canReadAudit) {
    redirect("/admin?forbidden=1");
  }

  const { tab } = await searchParams;
  const [users, roles, logs, mcpTokens] = await Promise.all([
    canManageUsers ? listAdminUsers() : Promise.resolve([]),
    canManageUsers ? listRolesWithPermissions() : Promise.resolve([]),
    canReadAudit ? listAdminAuditLogs({ limit: 150 }) : Promise.resolve([]),
    canManageUsers ? listMcpAccessTokens() : Promise.resolve([]),
  ]);

  const initialTab =
    tab === "audit" || !canManageUsers
      ? "audit"
      : tab === "mcp"
        ? "mcp"
        : "users";

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <UsersAndAuditManager
        currentAdminId={admin.id}
        canManageUsers={canManageUsers}
        canReadAudit={canReadAudit}
        initialTab={initialTab}
        initialUsers={users}
        roles={roles}
        initialLogs={logs}
        initialMcpTokens={mcpTokens}
      />
    </CmsShell>
  );
}
