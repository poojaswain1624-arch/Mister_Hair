import { AdminModuleHeader } from "@/components/admin/AdminGuideBanner";
import { AdminNav } from "@/components/admin/AdminNav";
import { DoctorsManager } from "@/components/admin/DoctorsManager";
import {
  listAdminBranches,
  listAdminDoctors,
  listAdminTreatments,
} from "@/lib/clinic-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminDoctorsPage() {
  const admin = await requireAdminPage("doctors:read");
  const [doctors, branches, treatments] = await Promise.all([
    listAdminDoctors(),
    listAdminBranches(),
    listAdminTreatments(),
  ]);
  const canManage = hasPermission(admin, "doctors:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AdminModuleHeader
          eyebrow="MEDICAL FACULTY CMS"
          title="Doctors & Surgical Team"
          description="Update doctor profiles, portraits, medical qualifications, registration details, and clinic assignments displayed on the Homepage and /doctors."
          liveHref="/doctors"
          liveLabel="View Live Doctors Page"
          steps={[
            "Choose a doctor on the left (or click + Add Doctor) to open their profile.",
            "Fill in credentials, focus areas, assigned branches/treatments, and upload a clean portrait.",
            "Check 'Credentials verified for public display', set Published, and click Save Changes.",
          ]}
        />

        <DoctorsManager
          initialDoctors={doctors}
          allBranches={branches.map((b) => ({ id: b.id, name: b.name }))}
          allServices={treatments.map((t) => ({ id: t.id, title: t.title }))}
          canManage={canManage}
        />
      </div>
    </>
  );
}
