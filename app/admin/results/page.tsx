import { CmsShell } from "@/components/admin/ui/CmsShell";
import { ResultsManager } from "@/components/admin/ResultsManager";
import {
  listAdminDoctorOptions,
  listAdminResults,
  listAdminTreatmentOptions,
} from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminResultsPage() {
  const admin = await requireAdminPage("results:read");
  const [results, doctors, treatments] = await Promise.all([
    listAdminResults(),
    listAdminDoctorOptions(),
    listAdminTreatmentOptions(),
  ]);
  const canManage = hasPermission(admin, "results:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <ResultsManager
        initialResults={results}
        doctors={doctors}
        services={treatments}
        canManage={canManage}
      />
    </CmsShell>
  );
}
