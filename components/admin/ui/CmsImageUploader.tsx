"use client";

import React, { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { uploadAdminMediaFile } from "@/lib/client-upload";
import { CmsField, CmsInput } from "@/components/admin/ui/CmsControls";

export type ImagePreviewRatio = "16:9" | "4:5" | "4:3";

const RATIO_CLASSES: Record<ImagePreviewRatio, string> = {
  "16:9": "aspect-video",
  "4:5": "aspect-[4/5] max-w-[300px]",
  "4:3": "aspect-[4/3]",
};

export function CmsImageUploader({
  label,
  imageUrl,
  imageAlt,
  folder,
  ratio = "16:9",
  onChangeUrl,
  onChangeAlt,
  urlError,
  altError,
  disabled = false,
}: {
  label: string;
  imageUrl: string;
  imageAlt: string;
  folder: string;
  ratio?: ImagePreviewRatio;
  onChangeUrl: (url: string) => void;
  onChangeAlt: (alt: string) => void;
  urlError?: string;
  altError?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const processFile = async (file: File) => {
    setUploading(true);
    setUploadError("");
    try {
      const asset = await uploadAdminMediaFile({
        file,
        altText: imageAlt,
        folder,
      });
      onChangeUrl(asset.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-[20px] md:grid-cols-12 md:gap-[24px]">
        <div className="col-span-12 md:col-span-6">
          <p className="mb-[6px] text-[13px] font-semibold text-[#16232B]">
            {label} preview
          </p>
          <div
            className={`relative w-full overflow-hidden rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] ${RATIO_CLASSES[ratio]}`}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={imageAlt || label}
                className={`h-full w-full object-cover ${
                  ratio === "4:5" ? "object-[50%_20%]" : "object-center"
                }`}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#5B6B75]">
                <ImageIcon className="h-7 w-7 opacity-50" />
                <span className="text-[13px]">No image selected</span>
              </div>
            )}
          </div>
        </div>

        <div className="col-span-12 flex flex-col justify-between gap-4 md:col-span-6">
          {!disabled && (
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
              onDrop={handleDrop}
              className={`flex min-h-[124px] cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed px-4 py-5 text-center transition-colors ${
                dragging
                  ? "border-[#0F4C5C] bg-[#0F4C5C]/5"
                  : "border-[#DDE3E7] bg-[#F6F8F9] hover:border-[#0F4C5C]/60"
              }`}
            >
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#0F4C5C]" />
              ) : (
                <Upload className="h-6 w-6 text-[#0F4C5C]" />
              )}
              <p className="mt-2 text-[13px] font-semibold text-[#16232B]">
                {uploading
                  ? "Uploading to media library..."
                  : "Drag & drop an image, or click to upload"}
              </p>
              <p className="mt-1 text-[12px] text-[#5B6B75]">
                JPEG, PNG, WebP, or AVIF up to 10 MB
              </p>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}

          {uploadError && (
            <p
              role="alert"
              className="rounded-[8px] border border-[#C53030]/30 bg-[#C53030]/8 px-3 py-2 text-[13px] font-medium text-[#C53030]"
            >
              {uploadError}
            </p>
          )}

          <CmsField label="Image URL" required error={urlError}>
            <CmsInput
              type="text"
              value={imageUrl}
              onChange={(e) => onChangeUrl(e.target.value)}
              disabled={disabled}
              hasError={Boolean(urlError)}
              placeholder="/assets/treatment-01.webp"
            />
          </CmsField>

          <CmsField
            label="Alt text (accessibility & SEO)"
            required
            error={altError}
          >
            <CmsInput
              type="text"
              value={imageAlt}
              onChange={(e) => onChangeAlt(e.target.value)}
              disabled={disabled}
              hasError={Boolean(altError)}
              placeholder="Describe what the photograph shows"
            />
          </CmsField>
        </div>
      </div>
    </div>
  );
}
