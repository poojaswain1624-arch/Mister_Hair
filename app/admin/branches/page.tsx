import { CmsShell } from "@/components/admin/ui/CmsShell";
import { BranchesManager } from "@/components/admin/BranchesManager";
import { listAdminBranches } from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminBranchesPage() {
  const admin = await requireAdminPage("branches:read");
  const branches = await listAdminBranches();
  const canManage = hasPermission(admin, "branches:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <BranchesManager initialBranches={branches} canManage={canManage} />
    </CmsShell>
  );
}
