import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/rbac";
import {
  deleteAdminPage,
  getAdminPageById,
  rollbackAdminPage,
  saveAdminPage,
} from "@/lib/page-service";

const seoSchema = z.object({
  metaTitle: z.string().max(180).default(""),
  metaDescription: z.string().max(360).default(""),
  canonicalUrl: z.string().max(400).default(""),
  robotsIndex: z.boolean().default(true),
  robotsFollow: z.boolean().default(true),
  ogTitle: z.string().max(180).default(""),
  ogDescription: z.string().max(360).default(""),
  ogImageUrl: z.string().max(400).default(""),
  sitemapEnabled: z.boolean().default(true),
});

const updatePageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Page title must be at least 2 characters.")
    .max(160),
  slug: z.string().max(140).optional().default(""),
  summary: z.string().max(400).optional().default(""),
  blocks: z.array(z.unknown()).default([]),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  revisionSummary: z.string().max(240).optional().default(""),
  seo: seoSchema.default({
    metaTitle: "",
    metaDescription: "",
    canonicalUrl: "",
    robotsIndex: true,
    robotsFollow: true,
    ogTitle: "",
    ogDescription: "",
    ogImageUrl: "",
    sitemapEnabled: true,
  }),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi("pages:read");
    const { id } = await context.params;
    const page = await getAdminPageById(id);
    if (!page) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }
    return NextResponse.json({ page });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/pages/[id]",
      "Failed to load page details."
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi("pages:manage");
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updatePageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid page payload." },
        { status: 400 }
      );
    }

    const page = await saveAdminPage({ ...parsed.data, id }, admin.id);
    revalidatePath(`/p/${page.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    return NextResponse.json({ page });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/pages/[id]",
      "Failed to update page."
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi("pages:manage");
    const { id } = await context.params;
    const body = (await req.json()) as { action?: string; revisionId?: string };

    if (body.action === "rollback" && body.revisionId) {
      const page = await rollbackAdminPage(id, body.revisionId, admin.id);
      revalidatePath(`/p/${page.slug}`);
      revalidatePath("/llms.txt");
      return NextResponse.json({ page });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/pages/[id]",
      "Failed to process page action."
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi("pages:manage");
    const { id } = await context.params;
    await deleteAdminPage(id, admin.id);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleAdminApiError(
      err,
      "DELETE /api/admin/pages/[id]",
      "Failed to delete page."
    );
  }
}
