import { AdminNav } from "@/components/admin/AdminNav";
import { BranchesManager } from "@/components/admin/BranchesManager";
import { listAdminBranches } from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminBranchesPage() {
  const admin = await requireAdminPage("branches:read");
  const branches = await listAdminBranches();
  const canManage = hasPermission(admin, "branches:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            CLINIC DIRECTORY CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Clinic Branches &amp; Locations
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Update branch details, hours, directions links, and flagship photographs shown on{" "}
            <span className="font-mono text-xs">/clinics</span> and the homepage.
          </p>
        </div>

        <BranchesManager initialBranches={branches} canManage={canManage} />
      </div>
    </>
  );
}
