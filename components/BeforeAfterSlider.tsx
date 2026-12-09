"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ResultCase } from "@/data/site";

export function BeforeAfterSlider({
  item,
}: {
  item: ResultCase & { needsRealPhoto?: boolean };
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(50);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setPercent(Math.max(0, Math.min(100, Math.round(raw))));
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const onPointerMove = (e: PointerEvent) => {
      updateFromClientX(e.clientX);
    };
    const onPointerUp = () => {
      setDragging(false);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [dragging, updateFromClientX]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPercent((p) => Math.max(0, p - step));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPercent((p) => Math.min(100, p + step));
    } else if (e.key === "Home") {
      e.preventDefault();
      setPercent(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setPercent(100);
    }
  };

  return (
    <article className="overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 sm:p-5">
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label={`Before and after comparison for ${item.procedure}. Use left and right arrow keys or drag to compare.`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        onPointerDown={handlePointerDown}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={handleKeyDown}
        className="relative aspect-[4/3] w-full cursor-ew-resize select-none overflow-hidden rounded-[18px] bg-[#1B1612] touch-none"
      >
        <Image
          src={item.afterImage}
          alt={item.afterAlt}
          fill
          draggable={false}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="pointer-events-none select-none object-cover object-[50%_25%] scale-[1.10]"
        />

        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          <Image
            src={item.beforeImage}
            alt={item.beforeAlt}
            fill
            draggable={false}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="pointer-events-none select-none object-cover object-[50%_25%] scale-[1.10]"
          />
        </div>

        <span
          className={`pointer-events-none absolute left-4 top-4 rounded-full border border-[#FBF8F3]/25 bg-[#1B1612]/80 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#FBF8F3] backdrop-blur-sm transition-opacity duration-200 ${
            percent < 12 ? "opacity-0" : "opacity-100"
          }`}
        >
          BEFORE
        </span>
        <span
          className={`pointer-events-none absolute right-4 top-4 rounded-full border border-[#E7B58C]/40 bg-[#A44E24]/90 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#FBF8F3] backdrop-blur-sm transition-opacity duration-200 ${
            percent > 88 ? "opacity-0" : "opacity-100"
          }`}
        >
          AFTER
        </span>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[2px] bg-[#E7B58C]"
          style={{ left: `${percent}%`, transform: "translateX(-50%)" }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FBF8F3] bg-[#A44E24] text-[#FBF8F3] shadow-lg">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M9 7L4 12L9 17M15 7L20 12L15 17"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 px-1">
        <div>
          <h3 className="font-display text-xl font-medium text-[#1B1612]">
            {item.procedure}
          </h3>
          <p className="mt-1 text-sm text-[#1B1612]/70">
            {item.monthsSinceSurgery} · {item.grafts} · {item.doctor}
          </p>
        </div>
      </div>
      <p className="mt-2 px-1 text-xs text-[#A44E24]">
        {item.needsRealPhoto === false
          ? "Published with written patient consent. Results vary."
          : item.note}
      </p>
    </article>
  );
}
