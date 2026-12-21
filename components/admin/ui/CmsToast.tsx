"use client";

import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface CmsToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

export function CmsToast({
  toast,
  onDismiss,
}: {
  toast: CmsToastMessage | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm"
    >
      <div
        className={`flex items-start gap-3 rounded-[10px] border bg-white px-4 py-3.5 shadow-lg ${
          isSuccess ? "border-[#1F8A5B]/35" : "border-[#C53030]/35"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F8A5B]" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C53030]" />
        )}
        <p className="text-[13px] font-medium leading-snug text-[#16232B]">
          {toast.text}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 shrink-0 rounded p-0.5 text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
