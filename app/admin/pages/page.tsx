import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import { ExternalLink, Layers, Pencil, Plus } from "lucide-react";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { listAdminPages } from "@/lib/page-service";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsCard, CmsStatusBadge } from "@/components/admin/ui/CmsControls";

export const dynamic = "force-dynamic";

export default async function AdminPagesListPage() {
  const admin = await requireAdminPage("pages:read");
  const pages = await listAdminPages();
  const canManage = hasPermission(admin, "pages:manage");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <CmsPageHeader
        eyebrow="Visual page builder"
        title="Custom landing pages"
        description="Build campaign, city, and offer landing pages using drag-and-drop clinical blocks published to /p/your-slug."
        actions={
          canManage && (
            <Link
              href="/admin/pages/new"
              className="inline-flex h-[44px] items-center gap-2 rounded-[8px] bg-[#0F4C5C] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#0B3A46]"
            >
              <Plus className="h-4 w-4" />
              <span>New landing page</span>
            </Link>
          )
        }
      />

      <CmsCard className="overflow-hidden !p-0">
        {pages.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Layers className="mx-auto h-8 w-8 text-[#0F4C5C]/60" />
            <h2 className="mt-3 text-[16px] font-semibold text-[#16232B]">
              No custom landing pages yet
            </h2>
            <p className="mt-1 text-[13px] text-[#5B6B75]">
              Create your first city, ad campaign, or procedure landing page with reusable blocks.
            </p>
            {canManage && (
              <Link
                href="/admin/pages/new"
                className="mt-5 inline-flex h-[42px] items-center gap-2 rounded-[8px] bg-[#0F4C5C] px-4 text-[14px] font-semibold text-white hover:bg-[#0B3A46]"
              >
                <Plus className="h-4 w-4" />
                <span>Create first page</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#DDE3E7] bg-[#F6F8F9] text-[12px] font-semibold text-[#5B6B75]">
                  <th className="px-5 py-3.5">Page title</th>
                  <th className="px-4 py-3.5">Public URL</th>
                  <th className="px-4 py-3.5">Blocks</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3E7]">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F6F8F9]/60">
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/pages/${p.id}`}
                        className="text-[15px] font-semibold text-[#16232B] hover:text-[#0F4C5C]"
                      >
                        {p.title}
                      </Link>
                      {p.summary && (
                        <p className="mt-0.5 line-clamp-1 text-[12px] text-[#5B6B75]">
                          {p.summary}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 font-mono text-[12px] text-[#0F4C5C]">
                      /p/{p.slug}
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#5B6B75]">
                      {p.blockCount} blocks
                    </td>
                    <td className="px-4 py-4">
                      <CmsStatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#5B6B75]">
                      {new Date(p.updatedAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {p.status === ContentStatus.PUBLISHED && (
                          <Link
                            href={`/p/${p.slug}`}
                            target="_blank"
                            className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#DDE3E7] bg-white px-3 text-[12px] font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                        <Link
                          href={`/admin/pages/${p.id}`}
                          className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] bg-[#0F4C5C] px-3 text-[12px] font-semibold text-white hover:bg-[#0B3A46]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Open builder</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CmsCard>
    </CmsShell>
  );
}
