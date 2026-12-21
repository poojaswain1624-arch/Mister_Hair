import { CmsShell } from "@/components/admin/ui/CmsShell";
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
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <DoctorsManager
        initialDoctors={doctors}
        allBranches={branches.map((b) => ({ id: b.id, name: b.name }))}
        allServices={treatments.map((t) => ({ id: t.id, title: t.title }))}
        canManage={canManage}
      />
    </CmsShell>
  );
}
