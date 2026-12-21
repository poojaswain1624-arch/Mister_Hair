import { AdminNav } from "@/components/admin/AdminNav";
import { TestimonialsManager } from "@/components/admin/TestimonialsManager";
import { listAdminTestimonials } from "@/lib/engagement-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  const admin = await requireAdminPage("testimonials:read");
  const testimonials = await listAdminTestimonials();
  const canManage = hasPermission(admin, "testimonials:manage");

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            PATIENT TRUST CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Patient Testimonials &amp; Consent Moderation
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Verify written patient consent before publishing stories to{" "}
            <span className="font-mono text-xs">/</span> and{" "}
            <span className="font-mono text-xs">/results</span>.
          </p>
        </div>

        <TestimonialsManager
          initialTestimonials={testimonials}
          canManage={canManage}
        />
      </div>
    </>
  );
}
