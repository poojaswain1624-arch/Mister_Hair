"use client";

import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { CmsButton } from "@/components/admin/ui/CmsControls";

export function CmsConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm delete",
  cancelLabel = "Cancel",
  variant = "danger",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => !busy && onCancel()}
        className="fixed inset-0 bg-[#16232B]/50 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-[12px] border border-[#DDE3E7] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                variant === "danger"
                  ? "bg-[#C53030]/12 text-[#C53030]"
                  : "bg-[#B7791F]/12 text-[#B7791F]"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h3
                id="cms-confirm-title"
                className="text-[16px] font-semibold text-[#16232B]"
              >
                {title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#5B6B75]">
                {message}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-[6px] p-1 text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <CmsButton
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </CmsButton>
          <CmsButton
            type="button"
            variant={variant === "danger" ? "danger" : "primary"}
            disabled={busy}
            onClick={onConfirm}
            className={
              variant === "danger"
                ? "!bg-[#C53030] !text-white !border-[#C53030] hover:!bg-[#A02323]"
                : ""
            }
          >
            {busy ? "Working..." : confirmLabel}
          </CmsButton>
        </div>
      </div>
    </div>
  );
}
