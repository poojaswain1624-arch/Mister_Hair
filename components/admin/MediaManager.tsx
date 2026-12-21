"use client";

import React, { useRef, useState } from "react";
import { Check, Copy, Loader2, Trash2, Upload } from "lucide-react";
import { uploadAdminMediaFile } from "@/lib/client-upload";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
} from "@/components/admin/ui/CmsControls";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState(initialAssets);
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

  const processUpload = async (file: File) => {
    setUploading(true);
    try {
      const asset = await uploadAdminMediaFile({
        file,
        altText: altText || file.name.replace(/\.[^.]+$/, ""),
        folder: "blog",
      });

      setAssets((prev) => [
        {
          ...asset,
          usageCount: 0,
          createdAt: new Date(asset.createdAt).toLocaleDateString("en-IN"),
        },
        ...prev,
      ]);
      setAltText("");
      setToast({
        id: Date.now(),
        type: "success",
        text: `Uploaded ${asset.filename}.`,
      });
    } catch (err) {
      setToast({
        id: Date.now(),
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/media?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Cannot delete asset.",
        });
        return;
      }
      const deletedName = deleteTarget.filename;
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted unused asset "${deletedName}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error deleting media asset.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const copyUrl = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setToast({ id: Date.now(), type: "success", text: "Image URL copied to clipboard." });
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      <div className="space-y-6">
        {canUpload && (
          <CmsCard
            title="Upload new image"
            description="Drag and drop JPEG, PNG, WebP, or AVIF images (up to 10 MB) into Supabase Storage."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Default alt text (optional)"
                htmlFor="media-alt"
                className="col-span-12"
              >
                <CmsInput
                  id="media-alt"
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe the photograph cleanly for accessibility & SEO"
                />
              </CmsField>

              <div className="col-span-12">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      inputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setDragging(false);
                    if (uploading) return;
                    const f = e.dataTransfer.files?.[0];
                    if (f) await processUpload(f);
                  }}
                  className={`flex min-h-[148px] cursor-pointer flex-col items-center justify-center rounded-[10px] border-2 border-dashed px-6 py-8 text-center transition-colors ${
                    dragging
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/5"
                      : "border-[#DDE3E7] bg-[#F6F8F9] hover:border-[#0F4C5C]/60"
                  }`}
                >
                  {uploading ? (
                    <Loader2 className="h-7 w-7 animate-spin text-[#0F4C5C]" />
                  ) : (
                    <Upload className="h-7 w-7 text-[#0F4C5C]" />
                  )}
                  <p className="mt-2.5 text-[14px] font-semibold text-[#16232B]">
                    {uploading
                      ? "Uploading to Supabase Storage..."
                      : "Drag & drop an image here, or click to select file"}
                  </p>
                  <p className="mt-1 text-[12px] text-[#5B6B75]">
                    Supports JPEG, PNG, WebP, and AVIF up to 10 MB
                  </p>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) await processUpload(f);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </CmsCard>
        )}

        {assets.length === 0 ? (
          <CmsCard>
            <p className="py-8 text-center text-[14px] text-[#5B6B75]">
              No uploaded media assets yet. Drop an image above to upload.
            </p>
          </CmsCard>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-[12px] border border-[#DDE3E7] bg-white"
              >
                <div className="aspect-video w-full overflow-hidden border-b border-[#DDE3E7] bg-[#F6F8F9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.altText}
                    className="h-full w-full object-cover object-center"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-1">
                    <p className="truncate text-[14px] font-semibold text-[#16232B]">
                      {asset.filename}
                    </p>
                    <p className="truncate text-[12px] text-[#5B6B75]">
                      Alt: {asset.altText || "None"}
                    </p>
                    <p className="text-[12px] text-[#5B6B75]">
                      {(asset.sizeBytes / 1024).toFixed(1)} KB · In use:{" "}
                      {asset.usageCount}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DDE3E7] pt-3">
                    <CmsButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => copyUrl(asset.id, asset.url)}
                    >
                      {copiedId === asset.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#1F8A5B]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </CmsButton>

                    {canDelete && (
                      <CmsButton
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={asset.usageCount > 0}
                        title={
                          asset.usageCount > 0
                            ? "Used by a page — cannot delete"
                            : "Delete unused image"
                        }
                        onClick={() => setDeleteTarget(asset)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </CmsButton>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CmsConfirmDialog
        open={deleteTarget !== null}
        title="Delete media asset?"
        message={`Are you sure you want to permanently remove "${deleteTarget?.filename ?? ""}" from storage?`}
        confirmLabel="Delete asset"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
