import { AdminModuleHeader } from "@/components/admin/AdminGuideBanner";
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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AdminModuleHeader
          eyebrow="CLINIC DIRECTORY CMS"
          title="Clinic Branches & Locations"
          description="Manage clinic branch addresses, opening hours, phone numbers, Google Maps links, and branch photos displayed on /clinics and in the Homepage dark showcase."
          liveHref="/clinics"
          liveLabel="View Live Clinics Page"
          steps={[
            "Select any clinic branch on the left (or search by city / branch name) or click + Add Branch.",
            "Update address, phone, Google Maps directions link, or upload a verified on-site branch photo.",
            "Mark Published and click Save Changes — flagship and top-ordered branches appear first.",
          ]}
        />

        <BranchesManager initialBranches={branches} canManage={canManage} />
      </div>
    </>
  );
}
