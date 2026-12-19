import crypto from "node:crypto";
import { NextResponse } from "next/server";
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

export async function GET() {
  try {
    await requireAdminApi("media:read");
    const assets = await prisma.mediaAsset.findMany({
      include: { _count: { select: { usages: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ assets });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[GET /api/admin/media]", err);
    return NextResponse.json({ error: "Failed to load media library." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("media:upload");
    const formData = await req.formData();
    const file = formData.get("file");
    const altText = String(formData.get("altText") ?? "").trim();
    const caption = String(formData.get("caption") ?? "").trim();
    const folder = String(formData.get("folder") ?? "blog")
      .replace(/[^a-z0-9-_]/gi, "")
      .toLowerCase() || "blog";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload JPEG, PNG, WebP, or AVIF." },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const safeBase = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-");
    const storageKey = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}`;

    const arrayBuffer = await file.arrayBuffer();
    const supabase = getSupabaseAdmin();
    const { error: uploadErr } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(storageKey, Buffer.from(arrayBuffer), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      console.error("[Supabase Storage upload error]", uploadErr);
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(storageKey);

    const asset = await prisma.mediaAsset.create({
      data: {
        url: publicUrlData.publicUrl,
        storageKey,
        bucket: MEDIA_BUCKET,
        filename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        altText: altText || file.name.replace(/\.[^.]+$/, ""),
        caption: caption || null,
        folder,
        uploadedById: admin.id,
      },
    });

    await writeAuditLog({
      userId: admin.id,
      action: "MEDIA_UPLOAD",
      entityType: "MediaAsset",
      entityId: asset.id,
      summary: `Uploaded ${file.name} (${storageKey})`,
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[POST /api/admin/media]", err);
    return NextResponse.json({ error: "Media upload failed." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("media:delete");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing asset id." }, { status: 400 });
    }

    const asset = await prisma.mediaAsset.findUnique({
      where: { id },
      include: { _count: { select: { usages: true } } },
    });
    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }
    if (asset._count.usages > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete this image because it is currently used by a blog post.",
        },
        { status: 409 }
      );
    }

    const supabase = getSupabaseAdmin();
    await supabase.storage.from(asset.bucket).remove([asset.storageKey]);
    await prisma.mediaAsset.delete({ where: { id } });

    await writeAuditLog({
      userId: admin.id,
      action: "MEDIA_DELETE",
      entityType: "MediaAsset",
      entityId: id,
      summary: `Deleted unused media ${asset.storageKey}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("[DELETE /api/admin/media]", err);
    return NextResponse.json({ error: "Delete failed." }, { status: 500 });
  }
}
