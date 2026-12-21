import { CmsShell } from "@/components/admin/ui/CmsShell";
import { TreatmentsManager } from "@/components/admin/TreatmentsManager";
import { listAdminTreatments } from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminTreatmentsPage() {
  const admin = await requireAdminPage("services:read");
  const treatments = await listAdminTreatments();
  const canManage = hasPermission(admin, "services:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <TreatmentsManager
        initialTreatments={treatments}
        canManage={canManage}
      />
    </CmsShell>
  );
}
