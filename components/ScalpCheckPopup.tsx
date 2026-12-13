"use client";

import { useEffect, useRef } from "react";

const idleDelayMs = 5_000;
const scalpCheckUrl = "https://appointment.misterhair.in/scalp-check/";
const activityEvents = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "touchmove"];

export function ScalpCheckPopup() {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
      aria-describedby="scalp-check-description"
      data-lenis-prevent
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overscroll-contain rounded-[24px] border border-ink/10 bg-cream text-ink shadow-2xl backdrop:bg-ink/65"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          aria-label="Close scalp check"
          onClick={() => dialogRef.current?.close()}
          className="absolute right-4 top-4 flex size-10 cursor-pointer items-center justify-center rounded-full border border-ink/15 hover:bg-sand"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4l8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <h2 id="scalp-check-title" className="pr-10 text-3xl font-medium leading-tight sm:text-4xl">
          Check your scalp in two minutes
        </h2>
        <p id="scalp-check-description" className="mt-3 text-sm leading-relaxed text-ink/75">
          Answer nine questions about your hair and scalp to get a hair health score and suggested next steps.
        </p>
        <a
          href={scalpCheckUrl}
          onClick={() => dialogRef.current?.close()}
          className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream hover:bg-copper"
        >
          Start scalp check
        </a>
      </div>
    </dialog>
  );
}
