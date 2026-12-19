import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { AdminNav } from "@/components/admin/AdminNav";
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
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            MEDIA LIBRARY
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            Uploaded Blog & Editorial Assets
          </h1>
        </div>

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
      </div>
    </>
  );
}
