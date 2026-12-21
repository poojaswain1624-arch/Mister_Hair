import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { SeoManager } from "@/components/admin/SeoManager";
import { getGlobalSettings, listAdminRedirects } from "@/lib/engagement-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const admin = await requireAdminPage();
  const canManageSeo = hasPermission(admin, "seo:manage");
  const canManageRedirects = hasPermission(admin, "redirects:manage");

  if (!canManageSeo && !canManageRedirects) {
    redirect("/admin?forbidden=1");
  }

  const [settings, redirects] = await Promise.all([
    getGlobalSettings(),
    listAdminRedirects(),
  ]);

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            SEARCH &amp; MIGRATION CONTROLS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Global SEO &amp; 301 Redirect Manager
          </h1>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            Configure sitewide search engine defaults, verification IDs, and{" "}
            <span className="font-mono text-xs">301 / 302</span> redirects for old URLs.
          </p>
        </div>

        <SeoManager
          initialSettings={settings}
          initialRedirects={redirects}
          canManageSeo={canManageSeo}
          canManageRedirects={canManageRedirects}
        />
      </div>
    </>
  );
}
