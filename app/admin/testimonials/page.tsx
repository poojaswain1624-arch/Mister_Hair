import { CmsShell } from "@/components/admin/ui/CmsShell";
import { TestimonialsManager } from "@/components/admin/TestimonialsManager";
import { listAdminTestimonials } from "@/lib/engagement-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  const admin = await requireAdminPage("testimonials:read");
  const testimonials = await listAdminTestimonials();
  const canManage = hasPermission(admin, "testimonials:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <TestimonialsManager
        initialTestimonials={testimonials}
        canManage={canManage}
      />
    </CmsShell>
  );
}
