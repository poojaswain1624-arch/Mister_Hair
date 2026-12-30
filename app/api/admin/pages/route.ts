import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/rbac";
import { listAdminPages, saveAdminPage } from "@/lib/page-service";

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

const createPageSchema = z.object({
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

export async function GET() {
  try {
    await requireAdminApi("pages:read");
    const pages = await listAdminPages();
    return NextResponse.json({ pages });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/pages",
      "Failed to load pages."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("pages:manage");
    const body = await req.json();
    const parsed = createPageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid page input." },
        { status: 400 }
      );
    }

    const page = await saveAdminPage(parsed.data, admin.id);
    revalidatePath(`/p/${page.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/pages",
      "Failed to create page."
    );
  }
}
