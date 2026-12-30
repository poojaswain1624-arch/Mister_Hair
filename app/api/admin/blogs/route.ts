import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminApi } from "@/lib/rbac";
import { upsertBlogPost } from "@/lib/blog-service";

const blogPayloadSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters.").max(180),
  slug: z.string().max(180).optional(),
  excerpt: z.string().min(10, "Excerpt must be at least 10 characters.").max(400),
  contentHtml: z.string().min(10, "Article content is required."),
  contentJson: z.unknown().optional(),
  authorName: z.string().min(2).max(120).default("Mister Hair Medical Team"),
  categoryName: z.string().max(80).optional(),
  tagsCsv: z.string().max(300).optional(),
  featuredMediaId: z.string().nullable().optional(),
  featuredImageUrl: z.string().nullable().optional(),
  featuredImageAlt: z.string().max(240).nullable().optional(),
  targetStatus: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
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

export async function GET(req: Request) {
  try {
    await requireAdminApi("blogs:read");
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const query = searchParams.get("q")?.trim();

    const posts = await prisma.blogPost.findMany({
      where: {
        ...(statusParam && statusParam !== "ALL"
          ? { status: statusParam as ContentStatus }
          : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { slug: { contains: query, mode: "insensitive" } },
                { authorName: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        featuredMedia: true,
        seoMetadata: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ posts });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (msg === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("[GET /api/admin/blogs]", err);
    return NextResponse.json({ error: "Failed to load blogs." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("blogs:create");
    const body = await req.json();
    const parsed = blogPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid blog data." },
        { status: 400 }
      );
    }

    const canPublish = hasPermission(admin, "blogs:publish");
    const post = await upsertBlogPost(parsed.data, admin.id, canPublish);

    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (msg === "FORBIDDEN" || msg === "FORBIDDEN_PUBLISH") {
      return NextResponse.json(
        { error: "You do not have permission to publish this post directly." },
        { status: 403 }
      );
    }
    if (msg === "SLUG_EXISTS") {
      return NextResponse.json(
        { error: "A blog post with that URL slug already exists." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/blogs]", err);
    return NextResponse.json({ error: "Failed to save blog post." }, { status: 500 });
  }
}
