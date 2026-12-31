import { cache } from "react";
import crypto from "node:crypto";
import { ContentStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { siteData } from "@/data/site";
import { calculateReadTime, sanitizeBlogHtml, slugify } from "@/lib/sanitize";
import { writeAuditLog } from "@/lib/rbac";

export interface PublicBlogSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  author: string;
  publishedAt: string;
  image: string;
  imageAlt: string;
  tags: { name: string; slug: string }[];
  robotsIndex?: boolean;
}

export interface PublicBlogDetail extends PublicBlogSummary {
  contentHtml: string;
  seo: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl: string;
    robotsIndex: boolean;
    robotsFollow: boolean;
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    schemaJson: Record<string, unknown> | null;
  };
}

function formatDisplayDate(date: Date | null): string {
  if (!date) return "Draft";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function staticFallbackPosts(): PublicBlogDetail[] {
  return siteData.blog.map((p) => ({
    id: p.slug,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    category: p.category,
    readTime: p.readTime,
    author: p.author,
    publishedAt: p.publishedAt,
    image: p.image,
    imageAlt: p.imageAlt,
    tags: [],
    contentHtml: p.sections
      .map((s) => `<h2>${s.heading}</h2><p>${s.body}</p>`)
      .join(""),
    seo: {
      metaTitle: p.title,
      metaDescription: p.excerpt,
      canonicalUrl: `${siteData.brand.domain}/blog/${p.slug}`,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: p.title,
      ogDescription: p.excerpt,
      ogImageUrl: p.image,
      schemaJson: null,
    },
  }));
}

function mapPostToDetail(
  post: Prisma.BlogPostGetPayload<{
    include: {
      categories: { include: { category: true } };
      tags: { include: { tag: true } };
      featuredMedia: true;
      seoMetadata: true;
    };
  }>
): PublicBlogDetail {
  const category = post.categories[0]?.category?.name ?? "Clinical Journal";
  const image = post.featuredMedia?.url || post.featuredImageUrl || "/assets/blog-01.webp";
  const imageAlt =
    post.featuredImageAlt || post.featuredMedia?.altText || post.title;
  const effectiveDate = post.publishedAt ?? post.scheduledFor ?? post.updatedAt;
  const canonicalUrl =
    post.seoMetadata?.canonicalUrl || `${siteData.brand.domain}/blog/${post.slug}`;

  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category,
    readTime: post.readTime,
    author: post.authorName,
    publishedAt: formatDisplayDate(effectiveDate),
    image,
    imageAlt,
    tags: post.tags.map((t) => ({ name: t.tag.name, slug: t.tag.slug })),
    contentHtml: post.contentHtml,
    seo: {
      metaTitle: post.seoMetadata?.metaTitle || post.title,
      metaDescription: post.seoMetadata?.metaDescription || post.excerpt,
      canonicalUrl,
      robotsIndex: post.seoMetadata?.robotsIndex ?? true,
      robotsFollow: post.seoMetadata?.robotsFollow ?? true,
      ogTitle: post.seoMetadata?.ogTitle || post.seoMetadata?.metaTitle || post.title,
      ogDescription:
        post.seoMetadata?.ogDescription ||
        post.seoMetadata?.metaDescription ||
        post.excerpt,
      ogImageUrl: post.seoMetadata?.ogImageUrl || image,
      schemaJson: (post.seoMetadata?.schemaJson as Record<string, unknown> | null) ?? null,
    },
  };
}

/**
 * Fetches lightweight metadata summaries for all publicly visible blog posts (without contentHtml).
 */
export async function getPublishedBlogSummaries(): Promise<PublicBlogSummary[]> {
  try {
    const now = new Date();
    const posts = await prisma.blogPost.findMany({
      where: {
        OR: [
          { status: ContentStatus.PUBLISHED },
          {
            status: ContentStatus.SCHEDULED,
            scheduledFor: { lte: now },
          },
        ],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        readTime: true,
        authorName: true,
        publishedAt: true,
        scheduledFor: true,
        updatedAt: true,
        featuredImageUrl: true,
        featuredImageAlt: true,
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        featuredMedia: { select: { url: true, altText: true } },
        seoMetadata: { select: { robotsIndex: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { scheduledFor: "desc" }, { createdAt: "desc" }],
    });

    return posts
      .filter((post) => post.seoMetadata?.robotsIndex !== false)
      .map((post) => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        category: post.categories[0]?.category?.name ?? "Clinical Journal",
        readTime: post.readTime,
        author: post.authorName,
        publishedAt: formatDisplayDate(
          post.publishedAt ?? post.scheduledFor ?? post.updatedAt
        ),
        image:
          post.featuredMedia?.url || post.featuredImageUrl || "/assets/blog-01.webp",
        imageAlt:
          post.featuredImageAlt || post.featuredMedia?.altText || post.title,
        tags: post.tags.map((t) => ({ name: t.tag.name, slug: t.tag.slug })),
        robotsIndex: post.seoMetadata?.robotsIndex ?? true,
      }));
  } catch (err) {
    console.error("[getPublishedBlogSummaries] Falling back to static posts:", err);
    return staticFallbackPosts();
  }
}

/**
 * Fetches all publicly visible blog posts (PUBLISHED or due SCHEDULED).
 */
export async function getPublishedBlogPosts(): Promise<PublicBlogSummary[]> {
  try {
    const now = new Date();
    const posts = await prisma.blogPost.findMany({
      where: {
        OR: [
          { status: ContentStatus.PUBLISHED },
          {
            status: ContentStatus.SCHEDULED,
            scheduledFor: { lte: now },
          },
        ],
      },
      include: {
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        featuredMedia: true,
        seoMetadata: true,
      },
      orderBy: [{ publishedAt: "desc" }, { scheduledFor: "desc" }, { createdAt: "desc" }],
    });

    return posts.map(mapPostToDetail);
  } catch (err) {
    console.error("[getPublishedBlogPosts] Falling back to static posts:", err);
    return staticFallbackPosts();
  }
}

/**
 * Fetches a single published blog post by slug, or looks up an active 301 redirect.
 */
export const getPublishedBlogPostBySlug = cache(
  async (slug: string): Promise<{
    post: PublicBlogDetail | null;
    redirectTo: string | null;
  }> => {
  try {
    const now = new Date();
    const post = await prisma.blogPost.findFirst({
      where: {
        slug,
        OR: [
          { status: ContentStatus.PUBLISHED },
          {
            status: ContentStatus.SCHEDULED,
            scheduledFor: { lte: now },
          },
        ],
      },
      include: {
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        featuredMedia: true,
        seoMetadata: true,
      },
    });

    if (post) {
      return { post: mapPostToDetail(post), redirectTo: null };
    }

    const redir = await prisma.redirect.findFirst({
      where: {
        fromPath: `/blog/${slug}`,
        isActive: true,
      },
    });

    if (redir) {
      await prisma.redirect
        .update({
          where: { id: redir.id },
          data: { hitCount: { increment: 1 }, lastHitAt: new Date() },
        })
        .catch(() => {});
      return { post: null, redirectTo: redir.toPath };
    }

    return { post: null, redirectTo: null };
  } catch (err) {
    console.error("[getPublishedBlogPostBySlug] Falling back to static:", err);
    const fallback = staticFallbackPosts().find((p) => p.slug === slug) ?? null;
    return { post: fallback, redirectTo: null };
  }
});

/**
 * Validates an expiring draft preview token and returns the blog post for private review.
 */
export async function getBlogPreviewBySlugAndToken(
  slug: string,
  token: string
): Promise<PublicBlogDetail | null> {
  if (!token) return null;
  const post = await prisma.blogPost.findFirst({
    where: {
      slug,
      previewToken: token,
      previewExpiresAt: { gt: new Date() },
    },
    include: {
      categories: { include: { category: true } },
      tags: { include: { tag: true } },
      featuredMedia: true,
      seoMetadata: true,
    },
  });
  return post ? mapPostToDetail(post) : null;
}

/**
 * Generates or refreshes an expiring 24-hour preview token for a blog post.
 */
export async function createOrRefreshPreviewToken(blogPostId: string, userId: string) {
  const token = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const updated = await prisma.blogPost.update({
    where: { id: blogPostId },
    data: {
      previewToken: token,
      previewExpiresAt: expiresAt,
      updatedById: userId,
    },
    select: { slug: true, previewToken: true, previewExpiresAt: true },
  });
  return updated;
}

export interface UpsertBlogInput {
  id?: string;
  title: string;
  slug?: string;
  excerpt: string;
  contentHtml: string;
  contentJson?: unknown;
  authorName: string;
  categoryName?: string;
  tagsCsv?: string;
  featuredMediaId?: string | null;
  featuredImageUrl?: string | null;
  featuredImageAlt?: string | null;
  targetStatus: ContentStatus;
  scheduledFor?: string | null;
  createRedirectOnSlugChange?: boolean;
  revisionSummary?: string;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    robotsIndex?: boolean;
    robotsFollow?: boolean;
    ogTitle?: string;
    ogDescription?: string;
    ogImageUrl?: string;
    sitemapEnabled?: boolean;
  };
}

/**
 * Creates or updates a blog post, records an immutable revision snapshot, updates SEO & media usage, and logs audit trail.
 */
export async function upsertBlogPost(
  input: UpsertBlogInput,
  actorId: string,
  canPublish: boolean
) {
  const cleanHtml = sanitizeBlogHtml(input.contentHtml || "<p></p>");
  const readTime = calculateReadTime(cleanHtml);
  const normalizedSlug = slugify(input.slug || input.title) || `post-${Date.now()}`;

  if (
    (input.targetStatus === ContentStatus.PUBLISHED ||
      input.targetStatus === ContentStatus.APPROVED ||
      input.targetStatus === ContentStatus.SCHEDULED) &&
    !canPublish
  ) {
    throw new Error("FORBIDDEN_PUBLISH");
  }

  const existing = input.id
    ? await prisma.blogPost.findUnique({
        where: { id: input.id },
        include: { seoMetadata: true, revisions: { orderBy: { version: "desc" }, take: 1 } },
      })
    : null;

  if (input.id && !existing) {
    throw new Error("NOT_FOUND");
  }

  const slugOwner = await prisma.blogPost.findUnique({ where: { slug: normalizedSlug } });
  if (slugOwner && slugOwner.id !== existing?.id) {
    throw new Error("SLUG_EXISTS");
  }

  const oldSlug = existing?.slug;
  const slugChanged = Boolean(existing && oldSlug && oldSlug !== normalizedSlug);

  // Sync SeoMetadata
  const seoPayload = {
    metaTitle: input.seo.metaTitle?.trim() || input.title.trim(),
    metaDescription: input.seo.metaDescription?.trim() || input.excerpt.trim(),
    canonicalUrl:
      input.seo.canonicalUrl?.trim() || `${siteData.brand.domain}/blog/${normalizedSlug}`,
    robotsIndex: input.seo.robotsIndex ?? true,
    robotsFollow: input.seo.robotsFollow ?? true,
    ogTitle: input.seo.ogTitle?.trim() || input.seo.metaTitle?.trim() || input.title.trim(),
    ogDescription:
      input.seo.ogDescription?.trim() ||
      input.seo.metaDescription?.trim() ||
      input.excerpt.trim(),
    ogImageUrl:
      input.seo.ogImageUrl?.trim() || input.featuredImageUrl?.trim() || "/assets/blog-01.webp",
    sitemapEnabled: input.seo.sitemapEnabled ?? true,
  };

  let seoMetadataId = existing?.seoMetadataId ?? null;
  if (seoMetadataId) {
    await prisma.seoMetadata.update({ where: { id: seoMetadataId }, data: seoPayload });
  } else {
    const createdSeo = await prisma.seoMetadata.create({ data: seoPayload });
    seoMetadataId = createdSeo.id;
  }

  const isPublishingNow = input.targetStatus === ContentStatus.PUBLISHED;
  const isScheduling = input.targetStatus === ContentStatus.SCHEDULED;
  const scheduledDate =
    isScheduling && input.scheduledFor ? new Date(input.scheduledFor) : null;

  const publishedAt = isPublishingNow
    ? existing?.publishedAt ?? new Date()
    : existing?.publishedAt ?? null;

  const postData = {
    title: input.title.trim(),
    slug: normalizedSlug,
    excerpt: input.excerpt.trim(),
    contentHtml: cleanHtml,
    contentJson: (input.contentJson as object) ?? undefined,
    status: input.targetStatus,
    readTime,
    authorName: input.authorName.trim() || "Mister Hair Medical Team",
    featuredMediaId: input.featuredMediaId || null,
    featuredImageUrl: input.featuredImageUrl?.trim() || null,
    featuredImageAlt: input.featuredImageAlt?.trim() || input.title.trim(),
    seoMetadataId,
    scheduledFor: scheduledDate,
    publishedAt,
    publishedById: isPublishingNow ? actorId : existing?.publishedById ?? null,
    updatedById: actorId,
  };

  const savedPost = existing
    ? await prisma.blogPost.update({
        where: { id: existing.id },
        data: postData,
      })
    : await prisma.blogPost.create({
        data: {
          ...postData,
          authorId: actorId,
          createdById: actorId,
        },
      });

  // Update category relation
  await prisma.blogPostCategory.deleteMany({ where: { blogPostId: savedPost.id } });
  const catName = input.categoryName?.trim() || "Clinical Journal";
  const catSlug = slugify(catName) || "clinical-journal";
  const category = await prisma.blogCategory.upsert({
    where: { slug: catSlug },
    update: { name: catName },
    create: { name: catName, slug: catSlug },
  });
  await prisma.blogPostCategory.create({
    data: { blogPostId: savedPost.id, categoryId: category.id },
  });

  // Update tag relations
  await prisma.blogPostTag.deleteMany({ where: { blogPostId: savedPost.id } });
  const tagNames = (input.tagsCsv || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
  for (const tagName of tagNames) {
    const tagSlug = slugify(tagName);
    if (!tagSlug) continue;
    const tag = await prisma.blogTag.upsert({
      where: { slug: tagSlug },
      update: { name: tagName },
      create: { name: tagName, slug: tagSlug },
    });
    await prisma.blogPostTag.create({
      data: { blogPostId: savedPost.id, tagId: tag.id },
    });
  }

  // Sync MediaUsage so published blog images cannot be deleted accidentally
  await prisma.mediaUsage.deleteMany({
    where: { entityType: "BlogPost", entityId: savedPost.id },
  });
  if (input.featuredMediaId) {
    await prisma.mediaUsage
      .upsert({
        where: {
          mediaAssetId_entityType_entityId_fieldName: {
            mediaAssetId: input.featuredMediaId,
            entityType: "BlogPost",
            entityId: savedPost.id,
            fieldName: "featuredImage",
          },
        },
        update: {},
        create: {
          mediaAssetId: input.featuredMediaId,
          entityType: "BlogPost",
          entityId: savedPost.id,
          fieldName: "featuredImage",
        },
      })
      .catch(() => {});
  }

  // Record immutable revision snapshot
  const latestVersion = existing?.revisions[0]?.version ?? 0;
  await prisma.blogPostRevision.create({
    data: {
      blogPostId: savedPost.id,
      version: latestVersion + 1,
      title: savedPost.title,
      slug: savedPost.slug,
      excerpt: savedPost.excerpt,
      contentHtml: savedPost.contentHtml,
      contentJson: (savedPost.contentJson as object) ?? undefined,
      seoSnapshot: seoPayload,
      summary:
        input.revisionSummary ||
        (existing ? `Saved (${savedPost.status})` : "Initial creation"),
      createdById: actorId,
    },
  });

  // Create one-hop 301 redirect if slug changed on a previously published post
  if (slugChanged && oldSlug && input.createRedirectOnSlugChange !== false) {
    await prisma.redirect.upsert({
      where: { fromPath: `/blog/${oldSlug}` },
      update: { toPath: `/blog/${normalizedSlug}`, isActive: true },
      create: {
        fromPath: `/blog/${oldSlug}`,
        toPath: `/blog/${normalizedSlug}`,
        statusCode: 301,
        isActive: true,
        createdById: actorId,
      },
    });
  }

  await writeAuditLog({
    userId: actorId,
    action: existing ? `BLOG_UPDATE_${savedPost.status}` : `BLOG_CREATE_${savedPost.status}`,
    entityType: "BlogPost",
    entityId: savedPost.id,
    summary: `${savedPost.title} (/blog/${savedPost.slug})`,
    metadata: { status: savedPost.status, slugChanged },
  });

  return savedPost;
}
