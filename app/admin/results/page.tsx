import { AdminModuleHeader } from "@/components/admin/AdminGuideBanner";
import { AdminNav } from "@/components/admin/AdminNav";
import { ResultsManager } from "@/components/admin/ResultsManager";
import {
  listAdminDoctors,
  listAdminResults,
  listAdminTreatments,
} from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminResultsPage() {
  const admin = await requireAdminPage("results:read");
  const [results, doctors, treatments] = await Promise.all([
    listAdminResults(),
    listAdminDoctors(),
    listAdminTreatments(),
  ]);
  const canManage = hasPermission(admin, "results:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AdminModuleHeader
          eyebrow="PATIENT OUTCOMES CMS"
          title="Before & After Gallery"
          description="Manage interactive before/after comparison sliders shown on /results and the Homepage. Only unedited photos with signed patient consent can be published."
          liveHref="/results"
          liveLabel="View Live Results Gallery"
          steps={[
            "Select a case on the left (e.g. case-01) or click + Add Case to add a new comparison.",
            "Upload both the Before and After photographs and confirm signed patient consent.",
            "Choose Published and click Save Changes — the top 4 cases also feature on the Homepage.",
          ]}
        />

        <ResultsManager
          initialResults={results}
          doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
          services={treatments.map((t) => ({ id: t.id, title: t.title }))}
          canManage={canManage}
        />
      </div>
    </>
  );
}
