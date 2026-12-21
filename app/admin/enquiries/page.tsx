import { CmsShell } from "@/components/admin/ui/CmsShell";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";
import { listAdminEnquiries } from "@/lib/engagement-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const admin = await requireAdminPage("enquiries:read");
  const enquiries = await listAdminEnquiries();
  const canManage = hasPermission(admin, "enquiries:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <EnquiriesManager initialEnquiries={enquiries} canManage={canManage} />
    </CmsShell>
  );
}
