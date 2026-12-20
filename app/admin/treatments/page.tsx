import { AdminNav } from "@/components/admin/AdminNav";
import { TreatmentsManager } from "@/components/admin/TreatmentsManager";
import { listAdminTreatments } from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminTreatmentsPage() {
  const admin = await requireAdminPage("services:read");
  const treatments = await listAdminTreatments();
  const canManage = hasPermission(admin, "services:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            CLINICAL PROTOCOLS CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Treatments &amp; FAQs
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Edit procedure overviews, candidacy criteria, steps, recovery guidance, and FAQs shown on{" "}
            <span className="font-mono text-xs">/treatments</span> and{" "}
            <span className="font-mono text-xs">/treatments/[slug]</span>.
          </p>
        </div>

        <TreatmentsManager
          initialTreatments={treatments}
          canManage={canManage}
        />
      </div>
    </>
  );
}
