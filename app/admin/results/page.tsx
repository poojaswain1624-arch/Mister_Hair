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
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            CLINICAL OUTCOMES CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Before &amp; After Gallery
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Manage unedited clinical comparisons shown on{" "}
            <span className="font-mono text-xs">/results</span> and the homepage.
            Written patient consent verification is enforced before publication.
          </p>
        </div>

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
