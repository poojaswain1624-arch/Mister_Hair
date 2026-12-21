import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { BlogEditorForm } from "@/components/admin/BlogEditorForm";

export const dynamic = "force-dynamic";

function toLocalDateTimeInput(d: Date | null): string {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default async function EditAdminBlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage("blogs:read");
  const { id } = await params;

  const post = await prisma.blogPost.findUnique({
    where: { id },
    include: {
      categories: { include: { category: true } },
      tags: { include: { tag: true } },
      featuredMedia: true,
      seoMetadata: true,
      revisions: {
        orderBy: { version: "desc" },
        take: 25,
        include: { createdBy: { select: { name: true, email: true } } },
      },
    },
  });

  if (!post) notFound();

  const canPublish = hasPermission(admin, "blogs:publish");
  const canArchive = hasPermission(admin, "blogs:archive");

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <BlogEditorForm
        canPublish={canPublish}
        canArchive={canArchive}
        initial={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          contentHtml: post.contentHtml,
          contentJson: post.contentJson ?? undefined,
          status: post.status,
          authorName: post.authorName,
          categoryName: post.categories[0]?.category?.name ?? "Clinical Journal",
          tagsCsv: post.tags.map((t) => t.tag.name).join(", "),
          featuredMediaId: post.featuredMediaId,
          featuredImageUrl: post.featuredMedia?.url || post.featuredImageUrl || "",
          featuredImageAlt: post.featuredImageAlt || post.featuredMedia?.altText || "",
          scheduledFor: toLocalDateTimeInput(post.scheduledFor),
          seo: {
            metaTitle: post.seoMetadata?.metaTitle ?? "",
            metaDescription: post.seoMetadata?.metaDescription ?? "",
            canonicalUrl: post.seoMetadata?.canonicalUrl ?? "",
            robotsIndex: post.seoMetadata?.robotsIndex ?? true,
            robotsFollow: post.seoMetadata?.robotsFollow ?? true,
            ogTitle: post.seoMetadata?.ogTitle ?? "",
            ogDescription: post.seoMetadata?.ogDescription ?? "",
            ogImageUrl: post.seoMetadata?.ogImageUrl ?? "",
            sitemapEnabled: post.seoMetadata?.sitemapEnabled ?? true,
          },
          revisions: post.revisions.map((r) => ({
            id: r.id,
            version: r.version,
            summary: r.summary,
            createdAt: r.createdAt.toLocaleString("en-IN", {
              dateStyle: "short",
              timeStyle: "short",
            }),
            authorLabel: r.createdBy?.name || r.createdBy?.email || "System",
          })),
        }}
      />
    </CmsShell>
  );
}
