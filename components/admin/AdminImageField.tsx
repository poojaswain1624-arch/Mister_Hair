"use client";

import React, { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { uploadAdminMediaFile } from "@/lib/client-upload";

interface AdminImageFieldProps {
  label: string;
  imageUrl: string;
  imageAlt: string;
  folder: string;
  onChangeUrl: (url: string) => void;
  onChangeAlt: (alt: string) => void;
  disabled?: boolean;
}

/**
 * Reusable admin image uploader + URL + alt text field backed by direct signed uploads.
 */
export function AdminImageField({
  label,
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
    <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
          {label}
        </span>
        {!disabled && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/20 bg-[#F3EBDF] px-3 py-1 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24] hover:text-[#A44E24] disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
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
        <p className="rounded-lg border border-red-700/25 bg-red-50 px-3 py-1.5 text-xs text-red-900">
          {error}
        </p>
      )}

      {imageUrl && (
        <div className="overflow-hidden rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={imageAlt || label}
            className="h-36 w-full object-cover object-center"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] font-medium text-[#1B1612]/70">
          Image URL
        </label>
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => onChangeUrl(e.target.value)}
          disabled={disabled}
          placeholder="/assets/..."
          className="mt-1 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 font-mono text-xs text-[#1B1612] focus:border-[#A44E24] focus:outline-none disabled:opacity-60"
        />
      </div>

      <div>
        <label className="block text-[11px] font-medium text-[#1B1612]/70">
          Alt Text (Accessibility &amp; SEO)
        </label>
        <input
          type="text"
          value={imageAlt}
          onChange={(e) => onChangeAlt(e.target.value)}
          disabled={disabled}
          placeholder="Describe photograph cleanly..."
          className="mt-1 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 text-xs text-[#1B1612] focus:border-[#A44E24] focus:outline-none disabled:opacity-60"
        />
      </div>
    </div>
  );
}
