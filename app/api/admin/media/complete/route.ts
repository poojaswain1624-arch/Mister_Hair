import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdmin, MEDIA_BUCKET } from "@/lib/supabase";
import { requireAdminApi, writeAuditLog } from "@/lib/rbac";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const completeSchema = z.object({
  storageKey: z.string().min(3).max(300),
  filename: z.string().min(1).max(200),
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.has(v)),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  altText: z.string().max(240).optional(),
  caption: z.string().max(400).optional(),
  folder: z.string().max(40).default("blog"),
});

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("media:upload");
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid media metadata." },
        { status: 400 }
      );
    }

    const folder =
      parsed.data.folder.replace(/[^a-z0-9-_]/gi, "").toLowerCase() || "blog";
    if (!parsed.data.storageKey.startsWith(`${folder}/`)) {
      return NextResponse.json({ error: "Invalid storage key." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: pub } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(parsed.data.storageKey);

    const asset = await prisma.mediaAsset.create({
      data: {
        url: pub.publicUrl,
        storageKey: parsed.data.storageKey,
        bucket: MEDIA_BUCKET,
        filename: parsed.data.filename,
        mimeType: parsed.data.mimeType,
        sizeBytes: parsed.data.sizeBytes,
        altText:
          parsed.data.altText?.trim() ||
          parsed.data.filename.replace(/\.[^.]+$/, ""),
        caption: parsed.data.caption?.trim() || null,
        folder,
        uploadedById: admin.id,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "MEDIA_UPLOAD",
      entityType: "MediaAsset",
      entityId: asset.id,
      summary: `Uploaded ${parsed.data.filename} (${parsed.data.storageKey})`,
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[POST /api/admin/media/complete]", err);
    return NextResponse.json({ error: "Failed to record uploaded media." }, { status: 500 });
  }
}
