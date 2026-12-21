import { ContentStatus } from "@prisma/client";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { BlogEditorForm } from "@/components/admin/BlogEditorForm";

export const dynamic = "force-dynamic";

export default async function NewAdminBlogPage() {
  const admin = await requireAdminPage("blogs:create");
  const canPublish = hasPermission(admin, "blogs:publish");
  const canArchive = hasPermission(admin, "blogs:archive");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <BlogEditorForm
        canPublish={canPublish}
        canArchive={canArchive}
        initial={{
          title: "",
          slug: "",
          excerpt: "",
          contentHtml: "<p></p>",
          status: ContentStatus.DRAFT,
          authorName: "Dr. Saranya Thulasidoss",
          categoryName: "Diagnostics",
          tagsCsv: "",
          featuredMediaId: null,
          featuredImageUrl: "/assets/blog-01.webp",
          featuredImageAlt: "",
          scheduledFor: "",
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
        }}
      />
    </CmsShell>
  );
}
