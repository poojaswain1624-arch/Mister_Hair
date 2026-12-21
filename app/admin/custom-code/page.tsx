import { CmsShell } from "@/components/admin/ui/CmsShell";
import { CustomCodeManager } from "@/components/admin/CustomCodeManager";
import { requireAdminPage } from "@/lib/rbac";
import { listAdminSnippets } from "@/lib/snippet-service";

export const dynamic = "force-dynamic";

export default async function AdminCustomCodePage() {
  const admin = await requireAdminPage("snippets:manage");
  const snippets = await listAdminSnippets();

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <CustomCodeManager initialSnippets={snippets} />
    </CmsShell>
  );
}
