"use client";

import React, { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { uploadAdminMediaFile } from "@/lib/client-upload";
import { ADMIN_INPUT_CLASS } from "@/components/admin/AdminGuideBanner";

interface AdminImageFieldProps {
  label: string;
  hint?: string;
  imageUrl: string;
  imageAlt: string;
  folder: string;
  onChangeUrl: (url: string) => void;
  onChangeAlt: (alt: string) => void;
  disabled?: boolean;
}

/**
 * Compact, evenly aligned image uploader + preview + URL + alt text field.
 */
export function AdminImageField({
  label,
  hint,
  imageUrl,
  imageAlt,
  folder,
  onChangeUrl,
  onChangeAlt,
  disabled = false,
}: AdminImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const asset = await uploadAdminMediaFile({
        file,
        altText: imageAlt,
        folder,
      });
      onChangeUrl(asset.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#F3EBDF]/35 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#1B1612]">{label}</p>
          {hint && <p className="text-[11px] text-[#1B1612]/60">{hint}</p>}
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1B1612]/20 bg-[#FBF8F3] px-3.5 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24] hover:text-[#A44E24] disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {error && (
        <p className="rounded-xl border border-red-700/25 bg-red-50 px-3 py-2 text-xs text-red-900">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-12 sm:items-start">
        <div className="sm:col-span-4">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#1B1612]/10 bg-[#FBF8F3]">
            {imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imageUrl}
                alt={imageAlt || label}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#1B1612]/40">
                No image selected
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 sm:col-span-8">
          <div>
            <label className="block text-[11px] font-semibold text-[#1B1612]/75">
              Photo URL (auto-filled when you upload)
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => onChangeUrl(e.target.value)}
              disabled={disabled}
              placeholder="/assets/..."
              className={`${ADMIN_INPUT_CLASS} mt-1 font-mono text-xs`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#1B1612]/75">
              Photo Description (for Google &amp; screen readers)
            </label>
            <input
              type="text"
              value={imageAlt}
              onChange={(e) => onChangeAlt(e.target.value)}
              disabled={disabled}
              placeholder="Briefly describe who or what is in this photo..."
              className={`${ADMIN_INPUT_CLASS} mt-1 text-xs`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
