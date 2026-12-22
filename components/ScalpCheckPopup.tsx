"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

const idleDelayMs = 5_000;
const scalpCheckUrl = "https://appointment.misterhair.in/scalp-check/";
const activityEvents = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "touchmove"];

export function ScalpCheckPopup() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [popupPhase, setPopupPhase] = useState<"closed" | "intro" | "check">("closed");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const listeners = new AbortController();
    const options = { passive: true, signal: listeners.signal };
    let idleTimer: number | undefined;
    let previousScrollTop = document.scrollingElement?.scrollTop ?? 0;

    function resetIdleTimer() {
      window.clearTimeout(idleTimer);
      if (!document.hidden) {
        idleTimer = window.setTimeout(showPopup, idleDelayMs);
      }
    }

    function showPopup() {
      if (document.hidden) return;

      const otherModal = document.querySelector('dialog[open], [aria-modal="true"]');
      const activeField = document.activeElement?.closest(
        'input, select, textarea, [contenteditable]:not([contenteditable="false"])',
      );
      if (otherModal || activeField) {
        resetIdleTimer();
        return;
      }

      dialog?.showModal();
      setPopupPhase("intro");
      listeners.abort();
      window.clearTimeout(idleTimer);
    }

    function handleScroll() {
      const scroller = document.scrollingElement;
      if (!scroller) return;

      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const scrollingDown = scrollTop > previousScrollTop;
      previousScrollTop = scrollTop;

      // The final scroll offset can land on a fractional pixel.
      if (scrollingDown && scrollHeight - clientHeight - scrollTop <= 1) {
        showPopup();
      } else {
        resetIdleTimer();
      }
    }

    for (const event of activityEvents) {
      window.addEventListener(event, resetIdleTimer, options);
    }
    window.addEventListener("scroll", handleScroll, options);
    document.addEventListener("visibilitychange", resetIdleTimer, options);
    resetIdleTimer();

    return () => {
      listeners.abort();
      window.clearTimeout(idleTimer);
    };
  }, []);

  const isCheckOpen = popupPhase === "check";

  return (
    <dialog
      id="scalp-check-popup"
      ref={dialogRef}
      aria-labelledby="scalp-check-title"
      data-lenis-prevent
      onClose={() => setPopupPhase("closed")}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className={`m-auto overflow-hidden rounded-[20px] border border-cream/15 bg-[#0B0A09] text-cream shadow-2xl backdrop:bg-ink/65 transition-all ${
        isCheckOpen
          ? "h-[min(46rem,calc(100dvh-1rem))] max-h-none w-[calc(100%-1rem)] max-w-3xl sm:h-[min(46rem,calc(100dvh-2rem))] sm:w-[calc(100%-2rem)]"
          : "max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl"
      }`}
    >
      <div className="flex h-full flex-col overflow-y-auto">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-cream/15 px-4 py-2.5 sm:px-5">
          <h2 id="scalp-check-title" className="text-base font-medium sm:text-lg">
            {isCheckOpen ? "Scalp check" : "Mister Hair · Free Scalp Analysis"}
          </h2>
          <button
            type="button"
            aria-label="Close scalp check"
            onClick={() => dialogRef.current?.close()}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-cream/20 hover:bg-cream/10 sm:size-11"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {popupPhase === "intro" && (
          <div className="flex flex-col">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#16120F]">
              <Image
                src="/assets/scalp-analysis-promo.jpg"
                alt="Mister Hair specialist performing a digital trichoscopy scalp analysis"
                width={1280}
                height={720}
                sizes="(max-width: 640px) 92vw, 576px"
                priority
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/45 to-transparent"
              />
            </div>

            <div className="space-y-4 px-5 pb-6 pt-3 sm:px-7 sm:pb-7">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#E3B45A]">
                  2-Minute Clinical Assessment
                </p>
                <h3 className="font-display text-2xl leading-tight text-cream sm:text-[28px]">
                  Check your scalp health &amp; hair density profile
                </h3>
                <p className="text-sm leading-relaxed text-cream/75">
                  Answer 9 quick clinical questions to receive your hair health score and guidance before a doctor-led trichoscopy scan.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPopupPhase("check")}
                className="flex h-12 w-full cursor-pointer items-center justify-center rounded-[12px] bg-[#E3B45A] px-5 text-sm font-bold tracking-[0.06em] text-[#14110F] transition-colors hover:bg-[#ECC371]"
              >
                TAKE FREE SCALP ANALYSIS
              </button>

              <p className="text-center text-xs text-cream/60">
                Takes ~2 minutes · Private until you choose to book
              </p>
            </div>
          </div>
        )}

        {isCheckOpen && (
          <iframe
            src={scalpCheckUrl}
            title="Mister Hair scalp check questionnaire"
            sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
            className="block min-h-0 w-full flex-1 border-0"
          />
        )}
      </div>
    </dialog>
  );
}
