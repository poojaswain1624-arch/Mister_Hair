import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { MediaManager } from "@/components/admin/MediaManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const admin = await requireAdminPage("media:read");
  const canUpload = hasPermission(admin, "media:upload");
  const canDelete = hasPermission(admin, "media:delete");

  const assets = await prisma.mediaAsset.findMany({
    include: { _count: { select: { usages: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <CmsPageHeader
        eyebrow="Media library"
        title="Uploaded clinical & editorial assets"
        description="Upload images to Supabase Storage, copy URLs into editors, and remove unused files."
      />

      <MediaManager
        canUpload={canUpload}
        canDelete={canDelete}
        initialAssets={assets.map((a) => ({
          id: a.id,
          url: a.url,
          filename: a.filename,
          mimeType: a.mimeType,
          sizeBytes: a.sizeBytes,
          altText: a.altText,
          folder: a.folder,
          usageCount: a._count.usages,
          createdAt: a.createdAt.toLocaleDateString("en-IN"),
        }))}
      />
    </CmsShell>
  );
}
