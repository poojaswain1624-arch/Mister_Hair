import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, MEDIA_BUCKET } from "@/lib/supabase";
import { requireAdminApi } from "@/lib/rbac";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const signSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.has(v), {
    message: "Unsupported file type. Upload JPEG, PNG, WebP, or AVIF.",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES, "Image must be 10 MB or smaller."),
  folder: z.string().max(40).default("blog"),
});

export async function POST(req: Request) {
  try {
    await requireAdminApi("media:upload");
    const body = await req.json();
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid upload request." },
        { status: 400 }
      );
    }

    const folder =
      parsed.data.folder.replace(/[^a-z0-9-_]/gi, "").toLowerCase() || "blog";
    const safeBase = parsed.data.filename
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-");
    const storageKey = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}`;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .createSignedUploadUrl(storageKey);

    if (error || !data?.signedUrl) {
      console.error("[/api/admin/media/sign]", error);
      return NextResponse.json(
        { error: error?.message || "Could not create signed upload URL." },
        { status: 500 }
      );
    }

    const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(storageKey);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      storageKey,
      publicUrl: pub.publicUrl,
      folder,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[POST /api/admin/media/sign]", err);
    return NextResponse.json({ error: "Failed to initialize upload." }, { status: 500 });
  }
}
