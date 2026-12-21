import { redirect } from "next/navigation";
import { CmsShell } from "@/components/admin/ui/CmsShell";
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
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <SeoManager
        initialSettings={settings}
        initialRedirects={redirects}
        canManageSeo={canManageSeo}
        canManageRedirects={canManageRedirects}
      />
    </CmsShell>
  );
}
