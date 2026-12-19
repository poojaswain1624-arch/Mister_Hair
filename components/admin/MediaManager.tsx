"use client";

import React, { useState } from "react";
import { Check, Copy, Trash2, Upload } from "lucide-react";

export interface MediaAssetItem {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  folder: string;
  usageCount: number;
  createdAt: string;
}

export function MediaManager({
  initialAssets,
  canUpload,
  canDelete,
}: {
  initialAssets: MediaAssetItem[];
  canUpload: boolean;
  canDelete: boolean;
}) {
  const [assets, setAssets] = useState(initialAssets);
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("altText", altText || file.name.replace(/\.[^.]+$/, ""));
      fd.append("folder", "blog");

      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as {
        asset?: {
          id: string;
          url: string;
          filename: string;
          mimeType: string;
          sizeBytes: number;
          altText: string;
          folder: string;
          createdAt: string;
        };
        error?: string;
      };

      if (!res.ok || !data.asset) {
        setFeedback({ type: "err", text: data.error || "Upload failed." });
        return;
      }

      setAssets((prev) => [
        {
          ...data.asset!,
          usageCount: 0,
          createdAt: new Date(data.asset!.createdAt).toLocaleDateString("en-IN"),
        },
        ...prev,
      ]);
      setAltText("");
      setFeedback({ type: "ok", text: `Uploaded ${data.asset.filename}.` });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Cannot delete asset." });
      return;
    }
    setAssets((prev) => prev.filter((a) => a.id !== id));
    setFeedback({ type: "ok", text: "Unused asset removed from storage." });
  };

  const copyUrl = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8">
      {canUpload && (
        <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6">
          <h2 className="font-display text-xl font-medium text-[#1B1612]">
            Upload Image to Supabase Storage (`media`)
          </h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Descriptive alt text (recommended)"
              className="flex-1 rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 text-sm"
            />
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1B1612] px-5 py-2.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? "Uploading..." : "Choose & Upload Image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-[#1B1612]/60">
            Allowed: JPEG, PNG, WebP, AVIF up to 10 MB.
          </p>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-[16px] border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-[#A44E24]/30 bg-[#F3EBDF] text-[#1B1612]"
              : "border-red-700/30 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {assets.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#1B1612]/15 p-10 text-center text-sm text-[#1B1612]/65">
          No uploaded media assets yet. Upload an image above or inside the Blog Editor.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col overflow-hidden rounded-[22px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-4"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#1B1612]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.url}
                  alt={asset.altText}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-3 flex-1 space-y-1">
                <p className="truncate text-sm font-semibold text-[#1B1612]">
                  {asset.filename}
                </p>
                <p className="truncate text-xs text-[#1B1612]/65">
                  Alt: {asset.altText}
                </p>
                <p className="text-[11px] text-[#1B1612]/55">
                  {(asset.sizeBytes / 1024).toFixed(1)} KB · In use: {asset.usageCount}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1B1612]/10 pt-3">
                <button
                  type="button"
                  onClick={() => copyUrl(asset.id, asset.url)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-1.5 text-xs font-semibold hover:border-[#A44E24]"
                >
                  {copiedId === asset.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#A44E24]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>

                {canDelete && (
                  <button
                    type="button"
                    disabled={asset.usageCount > 0}
                    title={
                      asset.usageCount > 0
                        ? "Used by a blog post — cannot delete"
                        : "Delete unused image"
                    }
                    onClick={() => handleDelete(asset.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-700/20 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
