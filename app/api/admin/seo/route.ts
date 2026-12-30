import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import {
  deleteAdminRedirect,
  getGlobalSettings,
  listAdminRedirects,
  saveAdminRedirect,
  saveGlobalSettings,
} from "@/lib/engagement-service";
import { hasPermission, requireAdminApi } from "@/lib/rbac";

const settingsSchema = z.object({
  siteName: z.string().min(2).max(120),
  defaultTitle: z.string().min(4).max(160),
  titleTemplate: z.string().min(2).max(80),
  defaultDescription: z.string().min(10).max(320),
  defaultOgImageUrl: z.string().min(1).max(400),
  phoneDisplay: z.string().min(4).max(40),
  whatsappNumber: z.string().min(4).max(40),
  contactEmail: z.string().email("Please enter a valid contact email."),
  googleSiteVerification: z.string().max(200).default(""),
  googleAnalyticsId: z.string().max(120).default(""),
  metaPixelId: z.string().max(120).default(""),
  instagramUrl: z.string().max(300).default(""),
  youtubeUrl: z.string().max(300).default(""),
  robotsAllowIndex: z.boolean().default(true),
});

const redirectSchema = z.object({
  id: z.string().optional(),
  fromPath: z.string().min(1, "Source path is required.").max(300),
  toPath: z.string().min(1, "Destination path or URL is required.").max(500),
  statusCode: z.coerce.number().int().default(301),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const admin = await requireAdminApi();
    if (
      !hasPermission(admin, "seo:manage") &&
      !hasPermission(admin, "redirects:manage")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const [settings, redirects] = await Promise.all([
      getGlobalSettings(),
      listAdminRedirects(),
    ]);
    return NextResponse.json({ settings, redirects });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/seo",
      "Failed to load SEO settings."
    );
  }
}

export async function PUT(req: Request) {
  try {
    const admin = await requireAdminApi("seo:manage");
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid global settings." },
        { status: 400 }
      );
    }
    const settings = await saveGlobalSettings(parsed.data, admin.id);
    revalidatePath("/", "layout");
    revalidatePath("/robots.txt");
    revalidatePath("/llms.txt");
    return NextResponse.json({ settings });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PUT /api/admin/seo",
      "Failed to save global SEO settings."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("redirects:manage");
    const body = await req.json();
    const parsed = redirectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid redirect rule." },
        { status: 400 }
      );
    }
    const redirectRule = await saveAdminRedirect(parsed.data, admin.id);
    return NextResponse.json({ redirect: redirectRule }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/seo",
      "Failed to create redirect rule."
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("redirects:manage");
    const body = await req.json();
    const parsed = redirectSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid redirect update." },
        { status: 400 }
      );
    }
    const redirectRule = await saveAdminRedirect(parsed.data, admin.id);
    return NextResponse.json({ redirect: redirectRule });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/seo",
      "Failed to update redirect rule."
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("redirects:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Redirect id is required." }, { status: 400 });
    }
    await deleteAdminRedirect(id, admin.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(
      err,
      "DELETE /api/admin/seo",
      "Failed to delete redirect rule."
    );
  }
}
