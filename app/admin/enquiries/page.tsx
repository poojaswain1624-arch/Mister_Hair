import { AdminNav } from "@/components/admin/AdminNav";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";
import { listAdminEnquiries } from "@/lib/engagement-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const admin = await requireAdminPage("enquiries:read");
  const enquiries = await listAdminEnquiries();
  const canManage = hasPermission(admin, "enquiries:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            CONSULTATION INTAKE &amp; CRM MONITOR
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Website Enquiries &amp; CRM Sync
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Track every <span className="font-mono text-xs">/contact</span> booking
            submission alongside Google Sheets, Kraya WhatsApp, and LeadSquared sync status.
          </p>
        </div>

        <EnquiriesManager
          initialEnquiries={enquiries}
          canManage={canManage}
        />
      </div>
    </>
  );
}
