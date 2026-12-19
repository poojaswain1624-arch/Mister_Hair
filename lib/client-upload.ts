export interface UploadedMediaAsset {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  folder: string;
  createdAt: string;
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 10 * 1024 * 1024;

async function readErrorText(res: Response, fallback: string): Promise<string> {
  try {
    const text = await res.text();
    const parsed = JSON.parse(text) as { error?: string; message?: string };
    return parsed.error || parsed.message || fallback;
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
}

/**
 * Uploads an image directly to Supabase Storage using a server-signed upload URL,
 * bypassing Vercel's 4.5 MB serverless function body limit, then persists MediaAsset metadata.
 */
export async function uploadAdminMediaFile({
  file,
  altText,
  caption,
  folder = "blog",
}: {
  file: File;
  altText?: string;
  caption?: string;
  folder?: string;
}): Promise<UploadedMediaAsset> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Unsupported file type. Upload JPEG, PNG, WebP, or AVIF.");
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error("Image must be 10 MB or smaller.");
  }

  const signRes = await fetch("/api/admin/media/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      folder,
    }),
  });
  if (!signRes.ok) {
    throw new Error(await readErrorText(signRes, "Failed to initialize upload"));
  }
  const { signedUrl, storageKey } = (await signRes.json()) as {
    signedUrl: string;
    storageKey: string;
  };

  const putRes = await fetch(signedUrl, {
    method: "PUT",
    headers: {
      "content-type": file.type,
      "cache-control": "max-age=3600",
    },
    body: file,
  });
  if (!putRes.ok) {
    throw new Error(await readErrorText(putRes, "Direct upload to storage failed"));
  }

  const completeRes = await fetch("/api/admin/media/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storageKey,
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      altText: altText || file.name.replace(/\.[^.]+$/, ""),
      caption,
      folder,
    }),
  });
  if (!completeRes.ok) {
    throw new Error(await readErrorText(completeRes, "Failed to save image metadata"));
  }

  const { asset } = (await completeRes.json()) as { asset: UploadedMediaAsset };
  return asset;
}
