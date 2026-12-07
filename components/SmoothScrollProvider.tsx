"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

interface MotionContextValue {
  isReady: boolean;
  prefersReducedMotion: boolean;
  isDesktop: boolean;
  scrollToTarget: (target: string | number | HTMLElement) => void;
  setPinnedScrollActive: (active: boolean) => void;
}

const MotionContext = createContext<MotionContextValue>({
  isReady: false,
  prefersReducedMotion: false,
  isDesktop: false,
  scrollToTarget: () => {},
  setPinnedScrollActive: () => {},
});

export function useMotionEnvironment() {
  return useContext(MotionContext);
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lenisRef = useRef<any>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [showCustomCursor, setShowCustomCursor] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const finePointerQuery = window.matchMedia("(pointer: fine)");

    const syncFlags = () => {
      const reduced = motionQuery.matches;
      const desktop = desktopQuery.matches;
      setPrefersReducedMotion(reduced);
      setIsDesktop(desktop);
      setShowCustomCursor(!reduced && desktop && finePointerQuery.matches);
      setIsReady(true);
    };

    syncFlags();
    motionQuery.addEventListener("change", syncFlags);
    desktopQuery.addEventListener("change", syncFlags);
    finePointerQuery.addEventListener("change", syncFlags);

    return () => {
      motionQuery.removeEventListener("change", syncFlags);
      desktopQuery.removeEventListener("change", syncFlags);
      finePointerQuery.removeEventListener("change", syncFlags);
    };
  }, []);

  useEffect(() => {
    if (!isReady || prefersReducedMotion) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    async function initSmoothScroll() {
      const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] =
        await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        lerp: 0.06,
        wheelMultiplier: 0.7,
        smoothWheel: true,
        touchMultiplier: 1,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      cleanupFn = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    }

    // Load Lenis cleanly when interactive desktop or mobile pinned story runs
    if (isDesktop) {
      initSmoothScroll();
    }

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [isReady, prefersReducedMotion, isDesktop]);

  useEffect(() => {
    if (!showCustomCursor || !cursorRef.current) return;
    const el = cursorRef.current;

    const onMove = (e: PointerEvent) => {
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      el.style.opacity = "1";
    };

    const onLeave = () => {
      el.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [showCustomCursor]);

  const setPinnedScrollActive = useCallback((active: boolean) => {
    const lenis = lenisRef.current;
    if (!lenis?.options) return;
    lenis.options.lerp = active ? 0.06 : 0.1;
    lenis.options.wheelMultiplier = active ? 0.7 : 1.0;
  }, []);

  const scrollToTarget = useCallback(
    (target: string | number | HTMLElement) => {
      if (lenisRef.current && !prefersReducedMotion && isDesktop) {
        lenisRef.current.scrollTo(target, { duration: 1.1 });
        return;
      }
      if (typeof target === "number") {
        window.scrollTo({ top: target, behavior: "smooth" });
      } else if (typeof target === "string") {
        const node = document.querySelector(target);
        node?.scrollIntoView({ behavior: "smooth" });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    },
    [prefersReducedMotion, isDesktop]
  );

  return (
    <MotionContext.Provider
      value={{
        isReady,
        prefersReducedMotion,
        isDesktop,
        scrollToTarget,
        setPinnedScrollActive,
      }}
    >
      {children}
      {showCustomCursor && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[90] -ml-2 -mt-2 h-4 w-4 rounded-full border border-[#A44E24]/70 bg-[#E7B58C]/15 opacity-0 mix-blend-multiply transition-opacity duration-200 will-change-transform"
        />
      )}
    </MotionContext.Provider>
  );
}
