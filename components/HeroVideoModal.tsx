"use client";

import React, { useEffect, useRef } from "react";

export function HeroVideoModal({
  open,
  onClose,
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
    document.body.style.overflow = "hidden";

    // Move focus inside modal on open
    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const v = videoRef.current;
    if (v) {
      v.muted = true;
      v.play().catch(() => {});
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      // Simple focus trap inside the modal
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      returnTarget?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-video-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#120D0A]/80 p-4 backdrop-blur-md sm:p-8"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-4xl overflow-hidden rounded-[24px] border border-[#E7B58C]/25 bg-[#1B1612] p-4 text-[#FBF8F3] shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2
              id="hero-video-modal-title"
              className="font-display text-lg font-medium sm:text-xl"
            >
              How a procedure works
            </h2>
            <span className="rounded-full border border-[#E7B58C]/35 bg-[#120D0A] px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#E7B58C]">
              Sound off
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close procedure video"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FBF8F3]/20 bg-[#120D0A] text-[#FBF8F3] transition-colors hover:border-[#E7B58C] hover:bg-[#A44E24]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-[18px] bg-[#120D0A]">
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster="/assets/video/process-poster.jpg"
            aria-label="Illustrative visualisation of a hair transplant journey"
            className="h-full w-full object-cover"
          >
            <source src="/assets/video/process-720.webm" type="video/webm" />
            <source
              src="/assets/video/process-720.mp4"
              type="video/mp4"
              media="(min-width: 768px)"
            />
            <source src="/assets/video/process-480.mp4" type="video/mp4" />
          </video>
        </div>

        <p className="mt-3 text-xs text-[#FBF8F3]/70">
          Illustrative visualisation of the process. Not an actual patient or doctor.
        </p>
      </div>
    </div>
  );
}
