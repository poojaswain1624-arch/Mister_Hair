import { notFound } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import {
  getPublishedBranches,
  getPublishedDoctors,
  getPublishedResults,
  getPublishedTreatments,
} from "@/lib/clinic-service";
import { getPublishedTestimonials } from "@/lib/engagement-service";
import { createDefaultBlock } from "@/lib/page-blocks";
import { getAdminPageById, type AdminPageDetail } from "@/lib/page-service";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { PageBuilderEditor } from "@/components/admin/PageBuilderEditor";

export const dynamic = "force-dynamic";

export default async function AdminPageBuilderRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isNew = id === "new";

  const admin = await requireAdminPage(isNew ? "pages:manage" : "pages:read");
  const canManage = hasPermission(admin, "pages:manage");

  const [existingPage, treatments, doctors, branches, results, testimonials] =
    await Promise.all([
      isNew ? Promise.resolve(null) : getAdminPageById(id),
      getPublishedTreatments(),
      getPublishedDoctors(),
      getPublishedBranches(),
      getPublishedResults(),
      getPublishedTestimonials(),
    ]);

  if (!isNew && !existingPage) {
    notFound();
  }

  const starterPage: AdminPageDetail = existingPage ?? {
    id: "",
    slug: "",
    title: "",
    summary: "",
    blocks: [
      createDefaultBlock("hero"),
      createDefaultBlock("treatments"),
      createDefaultBlock("cta"),
    ],
    status: ContentStatus.DRAFT,
    publishedAt: null,
    updatedAt: new Date().toISOString(),
    previewToken: "",
    seo: {
      metaTitle: "",
      metaDescription: "",
      canonicalUrl: "",
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: "",
      ogDescription: "",
      ogImageUrl: "",
      sitemapEnabled: true,
    },
    revisions: [],
  };

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <PageBuilderEditor
        initialPage={starterPage}
        isNew={isNew}
        canManage={canManage}
        renderContext={{
          treatments,
          doctors,
          branches,
          results,
          testimonials,
        }}
      />
    </CmsShell>
  );
}
