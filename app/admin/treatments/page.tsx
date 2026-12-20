import { AdminModuleHeader } from "@/components/admin/AdminGuideBanner";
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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AdminModuleHeader
          eyebrow="TREATMENTS & PROTOCOLS CMS"
          title="Treatments & FAQs"
          description="Manage every treatment card shown on your Homepage, Treatments directory, and individual treatment detail pages — including steps, candidacy points, recovery guidance, and FAQs."
          liveHref="/treatments"
          liveLabel="View Live Treatments Page"
          steps={[
            "Pick any treatment on the left list (or click + Add Treatment) to open it in the editor.",
            "Update headings, procedure steps, FAQs, or upload a new photo — each box tells you where it shows live.",
            "Set Status to Published and click Save Changes. Your live misterhair.in pages update immediately.",
          ]}
        />

        <TreatmentsManager
          initialTreatments={treatments}
          canManage={canManage}
        />
      </div>
    </>
  );
}
