import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminApi, writeAuditLog } from "@/lib/rbac";
import { createOrRefreshPreviewToken, upsertBlogPost } from "@/lib/blog-service";

const updateSchema = z.object({
  title: z.string().min(3).max(180),
  slug: z.string().max(180).optional(),
  excerpt: z.string().min(10).max(400),
  contentHtml: z.string().min(10),
  contentJson: z.unknown().optional(),
  authorName: z.string().min(2).max(120).default("Mister Hair Medical Team"),
  categoryName: z.string().max(80).optional(),
  tagsCsv: z.string().max(300).optional(),
  featuredMediaId: z.string().nullable().optional(),
  featuredImageUrl: z.string().nullable().optional(),
  featuredImageAlt: z.string().max(240).nullable().optional(),
  targetStatus: z.nativeEnum(ContentStatus),
  scheduledFor: z.string().nullable().optional(),
  createRedirectOnSlugChange: z.boolean().optional(),
  revisionSummary: z.string().max(200).optional(),
  seo: z
    .object({
      metaTitle: z.string().max(160).optional(),
      metaDescription: z.string().max(320).optional(),
      canonicalUrl: z.string().max(300).optional(),
      robotsIndex: z.boolean().optional(),
      robotsFollow: z.boolean().optional(),
      ogTitle: z.string().max(160).optional(),
      ogDescription: z.string().max(320).optional(),
      ogImageUrl: z.string().max(400).optional(),
      sitemapEnabled: z.boolean().optional(),
    })
    .default({}),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi("blogs:read");
    const { id } = await context.params;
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
    if (!post) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ post });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[GET /api/admin/blogs/[id]]", err);
    return NextResponse.json({ error: "Failed to load blog post." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi("blogs:edit");
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const canPublish = hasPermission(admin, "blogs:publish");
    const post = await upsertBlogPost({ ...parsed.data, id }, admin.id, canPublish);

    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    return NextResponse.json({ post });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN" || msg === "FORBIDDEN_PUBLISH") {
      return NextResponse.json(
        { error: "You do not have permission to publish or schedule articles." },
        { status: 403 }
      );
    }
    if (msg === "NOT_FOUND") return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (msg === "SLUG_EXISTS") {
      return NextResponse.json(
        { error: "Another blog post already uses that URL slug." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/blogs/[id]]", err);
    return NextResponse.json({ error: "Failed to update blog post." }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as { action?: string; revisionId?: string };

    if (body.action === "preview") {
      const admin = await requireAdminApi("blogs:read");
      const preview = await createOrRefreshPreviewToken(id, admin.id);
      return NextResponse.json({
        previewUrl: `/blog/preview/${preview.slug}?token=${preview.previewToken}`,
        expiresAt: preview.previewExpiresAt,
      });
    }

    if (body.action === "rollback" && body.revisionId) {
      const admin = await requireAdminApi("blogs:publish");
      const rev = await prisma.blogPostRevision.findFirst({
        where: { id: body.revisionId, blogPostId: id },
      });
      if (!rev) {
        return NextResponse.json({ error: "Revision not found." }, { status: 404 });
      }
      const existing = await prisma.blogPost.findUnique({
        where: { id },
        include: { revisions: { orderBy: { version: "desc" }, take: 1 } },
      });
      if (!existing) {
        return NextResponse.json({ error: "Post not found." }, { status: 404 });
      }

      const updated = await prisma.blogPost.update({
        where: { id },
        data: {
          title: rev.title,
          excerpt: rev.excerpt,
          contentHtml: rev.contentHtml,
          contentJson: (rev.contentJson as object) ?? undefined,
          updatedById: admin.id,
        },
      });

      const nextVersion = (existing.revisions[0]?.version ?? 0) + 1;
      await prisma.blogPostRevision.create({
        data: {
          blogPostId: id,
          version: nextVersion,
          title: updated.title,
          slug: updated.slug,
          excerpt: updated.excerpt,
          contentHtml: updated.contentHtml,
          contentJson: (updated.contentJson as object) ?? undefined,
          summary: `Rolled back to v${rev.version}`,
          createdById: admin.id,
        },
      });

      await writeAuditLog({
        userId: admin.id,
        action: "BLOG_ROLLBACK",
        entityType: "BlogPost",
        entityId: id,
        summary: `Rolled back "${updated.title}" to revision v${rev.version}`,
      });

      revalidatePath("/blog");
      revalidatePath(`/blog/${updated.slug}`);
      revalidatePath("/llms.txt");
      return NextResponse.json({ post: updated });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[POST /api/admin/blogs/[id]]", err);
    return NextResponse.json({ error: "Operation failed." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi("blogs:archive");
    const { id } = await context.params;
    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        status: ContentStatus.ARCHIVED,
        updatedById: admin.id,
      },
    });
    await writeAuditLog({
      userId: admin.id,
      action: "BLOG_ARCHIVE",
      entityType: "BlogPost",
      entityId: id,
      summary: `Archived "${post.title}"`,
    });
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    return NextResponse.json({ post });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[DELETE /api/admin/blogs/[id]]", err);
    return NextResponse.json({ error: "Failed to archive post." }, { status: 500 });
  }
}
