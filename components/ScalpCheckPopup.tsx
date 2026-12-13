"use client";

import { useEffect, useRef, useState } from "react";

const idleDelayMs = 5_000;
const scalpCheckUrl = "https://appointment.misterhair.in/scalp-check/";
const activityEvents = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "touchmove"];

export function ScalpCheckPopup() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showScalpCheck, setShowScalpCheck] = useState(false);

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
      setShowScalpCheck(true);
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

  return (
    <dialog
      id="scalp-check-popup"
      ref={dialogRef}
      aria-labelledby="scalp-check-title"
      data-lenis-prevent
      onClose={() => setShowScalpCheck(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto h-[min(46rem,calc(100dvh-1rem))] max-h-none w-[calc(100%-1rem)] max-w-3xl overflow-hidden rounded-[20px] border border-cream/15 bg-[#0B0A09] text-cream shadow-2xl backdrop:bg-ink/65 sm:h-[min(46rem,calc(100dvh-2rem))] sm:w-[calc(100%-2rem)]"
    >
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-cream/15 px-4 py-2">
          <h2 id="scalp-check-title" className="text-lg font-medium">
            Scalp check
          </h2>
          <button
            type="button"
            aria-label="Close scalp check"
            onClick={() => dialogRef.current?.close()}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-cream/20 hover:bg-cream/10"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {showScalpCheck && (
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
