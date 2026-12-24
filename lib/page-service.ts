import crypto from "node:crypto";
import { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";
import { normalizeBlocks, type PageBlock } from "@/lib/page-blocks";
import { sanitizeBlogHtml, slugify } from "@/lib/sanitize";

export interface PageSeoInput {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  sitemapEnabled: boolean;
}

export interface AdminPageListItem {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  status: ContentStatus;
  blockCount: number;
  updatedAt: string;
  publishedAt: string | null;
}

export interface AdminPageRevisionItem {
  id: string;
  version: number;
  title: string;
  slug: string;
  summary: string | null;
  createdAt: string;
  createdByName: string | null;
}

export interface AdminPageDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  blocks: PageBlock[];
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  previewToken: string;
  seo: PageSeoInput;
  revisions: AdminPageRevisionItem[];
}

export interface PublicBuiltPage {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  blocks: PageBlock[];
  seo: PageSeoInput;
}

function sanitizeBlocks(raw: unknown): PageBlock[] {
  const blocks = normalizeBlocks(raw);
  return blocks.map((block) => {
    if (block.type === "rich_text") {
      return {
        ...block,
        data: {
          ...block.data,
          html: sanitizeBlogHtml(block.data.html || ""),
        },
      };
    }
    return block;
  });
}

function mapSeo(
  seo?: {
    metaTitle: string | null;
    metaDescription: string | null;
    canonicalUrl: string | null;
    robotsIndex: boolean;
    robotsFollow: boolean;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImageUrl: string | null;
    sitemapEnabled: boolean;
  } | null
): PageSeoInput {
  return {
    metaTitle: seo?.metaTitle ?? "",
    metaDescription: seo?.metaDescription ?? "",
    canonicalUrl: seo?.canonicalUrl ?? "",
    robotsIndex: seo?.robotsIndex ?? true,
    robotsFollow: seo?.robotsFollow ?? true,
    ogTitle: seo?.ogTitle ?? "",
    ogDescription: seo?.ogDescription ?? "",
    ogImageUrl: seo?.ogImageUrl ?? "",
    sitemapEnabled: seo?.sitemapEnabled ?? true,
  };
}

export async function listAdminPages(): Promise<AdminPageListItem[]> {
  const rows = await prisma.page.findMany({
    orderBy: [{ updatedAt: "desc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      status: true,
      blocks: true,
      updatedAt: true,
      publishedAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    status: row.status,
    blockCount: Array.isArray(row.blocks) ? row.blocks.length : 0,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
  }));
}

export async function getAdminPageById(
  id: string
): Promise<AdminPageDetail | null> {
  const row = await prisma.page.findUnique({
    where: { id },
    include: {
      seoMetadata: true,
      revisions: {
        take: 20,
        orderBy: { version: "desc" },
        select: {
          id: true,
          version: true,
          title: true,
          slug: true,
          summary: true,
          createdAt: true,
          createdBy: { select: { name: true } },
        },
      },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary ?? "",
    blocks: normalizeBlocks(row.blocks),
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
    previewToken: row.previewToken ?? "",
    seo: mapSeo(row.seoMetadata),
    revisions: row.revisions.map((rev) => ({
      id: rev.id,
      version: rev.version,
      title: rev.title,
      slug: rev.slug,
      summary: rev.summary,
      createdAt: rev.createdAt.toISOString(),
      createdByName: rev.createdBy?.name ?? null,
    })),
  };
}

export interface SaveAdminPageInput {
  id?: string;
  title: string;
  slug?: string;
  summary?: string;
  blocks: unknown;
  status: ContentStatus;
  revisionSummary?: string;
  seo: PageSeoInput;
}

export async function saveAdminPage(
  input: SaveAdminPageInput,
  adminId: string
): Promise<AdminPageDetail> {
  const cleanTitle = input.title.trim();
  const cleanSlug = slugify(input.slug || cleanTitle) || `page-${Date.now()}`;
  const cleanBlocks = sanitizeBlocks(input.blocks);
  const isPublishing = input.status === ContentStatus.PUBLISHED;

  const existing = input.id
    ? await prisma.page.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          slug: true,
          seoMetadataId: true,
          publishedAt: true,
          previewToken: true,
        },
      })
    : null;

  if (input.id && !existing) {
    throw new Error("NOT_FOUND");
  }

  const duplicate = await prisma.page.findFirst({
    where: {
      slug: cleanSlug,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("Another custom page already uses this URL slug.");
  }

  const seoPayload = {
    metaTitle: input.seo.metaTitle.trim() || null,
    metaDescription: input.seo.metaDescription.trim() || null,
    canonicalUrl: input.seo.canonicalUrl.trim() || null,
    robotsIndex: Boolean(input.seo.robotsIndex),
    robotsFollow: Boolean(input.seo.robotsFollow),
    ogTitle: input.seo.ogTitle.trim() || null,
    ogDescription: input.seo.ogDescription.trim() || null,
    ogImageUrl: input.seo.ogImageUrl.trim() || null,
    sitemapEnabled: Boolean(input.seo.sitemapEnabled),
  };

  const savedId = await prisma.$transaction(async (tx) => {
    let seoMetadataId = existing?.seoMetadataId ?? null;
    if (seoMetadataId) {
      await tx.seoMetadata.update({
        where: { id: seoMetadataId },
        data: seoPayload,
      });
    } else {
      const createdSeo = await tx.seoMetadata.create({
        data: seoPayload,
        select: { id: true },
      });
      seoMetadataId = createdSeo.id;
    }

    const previewToken =
      existing?.previewToken || crypto.randomBytes(16).toString("hex");

    const pageId = existing
      ? (
          await tx.page.update({
            where: { id: existing.id },
            data: {
              slug: cleanSlug,
              title: cleanTitle,
              summary: input.summary?.trim() || null,
              blocks: cleanBlocks as unknown as Prisma.InputJsonValue,
              status: input.status,
              publishedAt: isPublishing
                ? existing.publishedAt ?? new Date()
                : existing.publishedAt,
              publishedById: isPublishing ? adminId : undefined,
              updatedById: adminId,
              previewToken,
              seoMetadataId,
            },
            select: { id: true },
          })
        ).id
      : (
          await tx.page.create({
            data: {
              slug: cleanSlug,
              title: cleanTitle,
              summary: input.summary?.trim() || null,
              blocks: cleanBlocks as unknown as Prisma.InputJsonValue,
              status: input.status,
              publishedAt: isPublishing ? new Date() : null,
              publishedById: isPublishing ? adminId : null,
              createdById: adminId,
              updatedById: adminId,
              previewToken,
              seoMetadataId,
            },
            select: { id: true },
          })
        ).id;

    const latestRev = await tx.pageRevision.findFirst({
      where: { pageId },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const nextVersion = (latestRev?.version ?? 0) + 1;

    await tx.pageRevision.create({
      data: {
        pageId,
        version: nextVersion,
        title: cleanTitle,
        slug: cleanSlug,
        blocks: cleanBlocks as unknown as Prisma.InputJsonValue,
        seoSnapshot: seoPayload as unknown as Prisma.InputJsonValue,
        summary:
          input.revisionSummary?.trim() ||
          `${existing ? "Saved" : "Created"} (${input.status.toLowerCase()}) · ${cleanBlocks.length} blocks`,
        createdById: adminId,
      },
    });

    return pageId;
  });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "page.update" : "page.create",
    entityType: "page",
    entityId: savedId,
    summary: `${existing ? "Updated" : "Created"} page "/p/${cleanSlug}" (${input.status})`,
  });

  const detail = await getAdminPageById(savedId);
  if (!detail) throw new Error("NOT_FOUND");
  return detail;
}

export async function rollbackAdminPage(
  pageId: string,
  revisionId: string,
  adminId: string
): Promise<AdminPageDetail> {
  const revision = await prisma.pageRevision.findFirst({
    where: { id: revisionId, pageId },
  });
  if (!revision) throw new Error("NOT_FOUND");

  const existing = await prisma.page.findUnique({
    where: { id: pageId },
    select: { seoMetadataId: true, status: true },
  });
  if (!existing) throw new Error("NOT_FOUND");

  await prisma.$transaction(async (tx) => {
    const seoSnap =
      revision.seoSnapshot && typeof revision.seoSnapshot === "object"
        ? (revision.seoSnapshot as Partial<PageSeoInput>)
        : null;

    if (seoSnap && existing.seoMetadataId) {
      await tx.seoMetadata.update({
        where: { id: existing.seoMetadataId },
        data: {
          metaTitle: seoSnap.metaTitle ?? null,
          metaDescription: seoSnap.metaDescription ?? null,
          canonicalUrl: seoSnap.canonicalUrl ?? null,
          robotsIndex: seoSnap.robotsIndex ?? true,
          robotsFollow: seoSnap.robotsFollow ?? true,
          ogTitle: seoSnap.ogTitle ?? null,
          ogDescription: seoSnap.ogDescription ?? null,
          ogImageUrl: seoSnap.ogImageUrl ?? null,
          sitemapEnabled: seoSnap.sitemapEnabled ?? true,
        },
      });
    }

    await tx.page.update({
      where: { id: pageId },
      data: {
        title: revision.title,
        blocks: revision.blocks as Prisma.InputJsonValue,
        updatedById: adminId,
      },
    });

    const latestRev = await tx.pageRevision.findFirst({
      where: { pageId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    await tx.pageRevision.create({
      data: {
        pageId,
        version: (latestRev?.version ?? 0) + 1,
        title: revision.title,
        slug: revision.slug,
        blocks: revision.blocks as Prisma.InputJsonValue,
        seoSnapshot: revision.seoSnapshot ?? undefined,
        summary: `Restored from v${revision.version}`,
        createdById: adminId,
      },
    });
  });

  await writeAuditLog({
    userId: adminId,
    action: "page.rollback",
    entityType: "page",
    entityId: pageId,
    summary: `Rolled back page "${revision.title}" to revision v${revision.version}`,
  });

  const detail = await getAdminPageById(pageId);
  if (!detail) throw new Error("NOT_FOUND");
  return detail;
}

export async function deleteAdminPage(id: string, adminId: string) {
  const existing = await prisma.page.findUnique({
    where: { id },
    select: { id: true, title: true, slug: true },
  });
  if (!existing) throw new Error("NOT_FOUND");

  await prisma.page.delete({ where: { id } });

  await writeAuditLog({
    userId: adminId,
    action: "page.delete",
    entityType: "page",
    entityId: id,
    summary: `Deleted page "/p/${existing.slug}" (${existing.title})`,
  });
}

// -----------------------------------------------------------------------------
// PUBLIC READERS
// -----------------------------------------------------------------------------

export async function getPublishedPageBySlug(
  slug: string
): Promise<PublicBuiltPage | null> {
  try {
    const row = await prisma.page.findFirst({
      where: {
        slug,
        status: ContentStatus.PUBLISHED,
      },
      include: { seoMetadata: true },
    });
    if (!row) return null;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      blocks: normalizeBlocks(row.blocks),
      seo: mapSeo(row.seoMetadata),
    };
  } catch (err) {
    console.error("[page-service] Failed loading public page:", err);
    return null;
  }
}

export async function getPagePreviewBySlugAndToken(
  slug: string,
  token: string
): Promise<PublicBuiltPage | null> {
  if (!token.trim()) return null;
  try {
    const row = await prisma.page.findFirst({
      where: {
        slug,
        previewToken: token.trim(),
      },
      include: { seoMetadata: true },
    });
    if (!row) return null;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      blocks: normalizeBlocks(row.blocks),
      seo: mapSeo(row.seoMetadata),
    };
  } catch (err) {
    console.error("[page-service] Failed loading preview page:", err);
    return null;
  }
}
