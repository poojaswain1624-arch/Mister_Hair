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
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            MEDICAL TEAM CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Doctors &amp; Surgical Team
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Manage surgeon portraits, qualifications, registration details, and branch assignments shown on{" "}
            <span className="font-mono text-xs">/doctors</span> and the homepage.
          </p>
        </div>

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
