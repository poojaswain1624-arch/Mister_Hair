"use client";

import React, { useEffect, useRef, useState } from "react";
import { siteData } from "@/data/site";
import { useMotionEnvironment } from "@/components/SmoothScrollProvider";
import { MagneticButton } from "@/components/MagneticButton";
import { HeroVideoModal } from "@/components/HeroVideoModal";

export interface StoryStageConfig {
  id: "face" | "hairline" | "scalp" | "follicle" | "anatomy";
  img: string;
  origin: readonly [number, number];
  zoomFrom?: number;
  zoomTo: number;
  mobileFocalX: number;
}

const STAGES: StoryStageConfig[] = [
  {
    id: "face",
    img: "01-portrait",
    origin: [68.5, 22.5],
    zoomFrom: 1,
    zoomTo: 2.4,
    mobileFocalX: 70,
  },
  {
    id: "hairline",
    img: "02-hairline",
    origin: [60.25, 45],
    zoomFrom: 1,
    zoomTo: 2.8,
    mobileFocalX: 60,
  },
  {
    id: "scalp",
    img: "03-scalp",
    origin: [50, 50],
    zoomFrom: 1,
    zoomTo: 2.6,
    mobileFocalX: 50,
  },
  {
    id: "follicle",
    img: "04-follicle",
    origin: [50, 49],
    zoomFrom: 1,
    zoomTo: 2.6,
    mobileFocalX: 50,
  },
  {
    id: "anatomy",
    img: "05-anatomy",
    origin: [65, 50],
    zoomFrom: 1.35,
    zoomTo: 1,
    mobileFocalX: 65,
  },
];

const STORY_ASPECT = 2576 / 1438; // 1.791377 (16:9)

export function HomeScrollStory() {
  const {
    isReady,
    prefersReducedMotion,
    isDesktop,
    scrollToTarget,
    setPinnedScrollActive,
  } = useMotionEnvironment();

  const usePinnedStory = isReady && !prefersReducedMotion;

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseFading, setPhraseFading] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [depthPct, setDepthPct] = useState(0); // 0..100 across the 5 depth markers
  const [inStory, setInStory] = useState(true);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const videoTriggerRef = useRef<HTMLButtonElement | null>(null);

  const containerRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const heroPortraitCaptionRef = useRef<HTMLParagraphElement | null>(null);
  const layerWrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const layerImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const stage1BrightnessRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const darkScrimRef = useRef<HTMLDivElement | null>(null);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const anatomyListWrapRef = useRef<HTMLUListElement | null>(null);
  const anatomyLabelRefs = useRef<(HTMLLIElement | null)[]>([]);
  const anatomyPointerRefs = useRef<(SVGGElement | null)[]>([]);
  const depthGaugeWrapRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scrollTriggerRef = useRef<any>(null);

  // Rotate hero phrase every 3s
  useEffect(() => {
    if (prefersReducedMotion) return;
    let timer = 0;
    const id = window.setInterval(() => {
      setPhraseFading(true);
      timer = window.setTimeout(() => {
        setPhraseIndex(
          (prev) => (prev + 1) % siteData.hero.rotatingPhrases.length
        );
        setPhraseFading(false);
      }, 200);
    }, 3000);
    return () => {
      window.clearInterval(id);
      if (timer) window.clearTimeout(timer);
    };
  }, [prefersReducedMotion]);

  // Decode stages 3–5 in background while stage 1 holds
  useEffect(() => {
    if (!usePinnedStory) return;
    const decodeTimer = window.setTimeout(() => {
      [2, 3, 4].forEach((idx) => {
        const img = layerImgRefs.current[idx];
        if (img && typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      });
    }, 150);
    return () => window.clearTimeout(decodeTimer);
  }, [usePinnedStory]);

  // Helper to compute exact xPercent / yPercent so origin [ox, oy] lands dead-center at screen center
  const computeLayerTransform = (
    stage: StoryStageConfig,
    scale: number,
    isMobileView: boolean
  ) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const wrapW = Math.max(vw, vh * STORY_ASPECT);
    const wrapH = Math.max(vh, vw / STORY_ASPECT);

    const [ox, oy] = stage.origin;
    const zFrom = stage.zoomFrom ?? 1;
    const zTo = stage.zoomTo;

    // Progress t along this stage's zoom [0..1]
    const denom = zTo - zFrom;
    const t = denom === 0 ? 0 : Math.max(0, Math.min(1, (scale - zFrom) / denom));

    // At scale=1 on mobile, keep mobileFocalX visible inside viewport
    const maxSafeX0 = Math.max(0, ((wrapW - vw) / (2 * wrapW)) * 100);
    const baseShiftX = isMobileView
      ? Math.max(-maxSafeX0, Math.min(maxSafeX0, 50 - stage.mobileFocalX))
      : 0;

    // Target shift so [ox, oy] sits at viewport center when zoomed
    const targetShiftX = (50 - ox) * scale;
    const targetShiftY = (50 - oy) * scale;

    // Max safe shift at current scale so edges never enter viewport
    const maxSafeScaleX = Math.max(0, 50 * (scale - vw / wrapW));
    const maxSafeScaleY = Math.max(0, 50 * (scale - vh / wrapH));

    let xPct = 0;
    let yPct = 0;

    if (zTo >= zFrom) {
      // Zooming in: start at baseShiftX (0 on desktop), end at targetShiftX
      const rawX = baseShiftX * (1 - t) + targetShiftX * t;
      const rawY = targetShiftY * t;
      xPct = Math.max(-maxSafeScaleX, Math.min(maxSafeScaleX, rawX));
      yPct = Math.max(-maxSafeScaleY, Math.min(maxSafeScaleY, rawY));
    } else {
      // Stage 5 pullback (1.35 -> 1): start shifted toward [65,50], end at baseShiftX
      const rawX = targetShiftX * (1 - t) + baseShiftX * t;
      const rawY = targetShiftY * (1 - t);
      xPct = Math.max(-maxSafeScaleX, Math.min(maxSafeScaleX, rawX));
      yPct = Math.max(-maxSafeScaleY, Math.min(maxSafeScaleY, rawY));
    }

    return { xPct, yPct };
  };

  // Main GSAP ScrollTrigger 0..100 timeline
  useEffect(() => {
    if (!usePinnedStory) return;
    const pinned = pinnedRef.current;
    if (!pinned) return;

    let cancelled = false;
    let revertFn: (() => void) | null = null;

    async function setupTimeline() {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !pinnedRef.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const isMobileView = window.innerWidth < 768;

      const ctx = gsap.context(() => {
        // Set initial transforms before first frame
        STAGES.forEach((stage, idx) => {
          const el = layerWrapRefs.current[idx];
          if (!el) return;
          const startScale = stage.zoomFrom ?? 1;
          const { xPct, yPct } = computeLayerTransform(
            stage,
            startScale,
            isMobileView
          );
          gsap.set(el, {
            scale: startScale,
            xPercent: xPct,
            yPercent: yPct,
            opacity: idx === 0 ? 1 : 0,
            filter: "blur(0px)",
          });
        });

        const proxy = {
          s0: 1,
          s1: 1,
          s2: 1,
          s3: 1,
          s4: 1.35,
          vig: 0.08,
          depth: 0,
        };

        const applyStageTransform = (idx: number, scale: number) => {
          const el = layerWrapRefs.current[idx];
          if (!el) return;
          const { xPct, yPct } = computeLayerTransform(
            STAGES[idx],
            scale,
            isMobileView
          );
          gsap.set(el, { scale, xPercent: xPct, yPercent: yPct });
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: pinned,
            start: "top top",
            end: isMobileView ? "+=600%" : "+=900%",
            pin: true,
            scrub: 2,
            anticipatePin: 1,
            onToggle: (self) => {
              setPinnedScrollActive(self.isActive);
              if (self.isActive) setInStory(true);
            },
            onLeave: () => setInStory(false),
            onEnterBack: () => setInStory(true),
            onUpdate: (self) => {
              const p = self.progress * 100;
              if (p < 20) setActiveStage(0);
              else if (p < 40) setActiveStage(1);
              else if (p < 60) setActiveStage(2);
              else if (p < 80) setActiveStage(3);
              else setActiveStage(4);

              // Depth gauge tracking:
              // Stages 1-2 (0..42): Surface (0%)
              // Stage 3 (44..62): Epidermis (25%)
              // Stage 4 (64..82): Dermis (50%)
              // Stage 5 (82..100): Follicle bulb (75%) -> Subcutaneous fat (100%)
              let d = 0;
              if (p <= 40) d = 0;
              else if (p <= 46) d = ((p - 40) / 6) * 25;
              else if (p <= 60) d = 25;
              else if (p <= 66) d = 25 + ((p - 60) / 6) * 25;
              else if (p <= 80) d = 50;
              else d = 50 + ((p - 80) / 20) * 50;
              setDepthPct(Math.max(0, Math.min(100, d)));
            },
          },
        });

        scrollTriggerRef.current = tl.scrollTrigger;

        // Helper to animate a caption's line-by-line entrance and exit
        const addCaption = (idx: number, inAt: number, outAt?: number) => {
          const cap = captionRefs.current[idx];
          if (!cap) return;
          const lines = cap.querySelectorAll("[data-line]");
          tl.fromTo(
            cap,
            { opacity: 0 },
            { opacity: 1, duration: 2 },
            inAt
          );
          if (lines.length) {
            tl.fromTo(
              lines,
              { y: 24, opacity: 0 },
              { y: 0, opacity: 1, stagger: 0.7, duration: 2.5, ease: "power3.out" },
              inAt
            );
          }
          if (outAt !== undefined) {
            tl.to(
              cap,
              { opacity: 0, y: -16, duration: 2.5, ease: "power2.in" },
              outAt
            );
          }
        };

        // 0-6: Stage 1 holds (hero copy visible)
        // 6-10: Hero copy fades up and out
        if (heroCopyRef.current) {
          tl.to(
            heroCopyRef.current,
            { opacity: 0, y: -48, duration: 4, ease: "power2.inOut" },
            6
          );
        }
        if (heroPortraitCaptionRef.current) {
          tl.to(
            heroPortraitCaptionRef.current,
            { opacity: 0, duration: 3 },
            6
          );
        }

        // Caption 01 reveals cleanly once hero exits, fades before stage 2
        addCaption(0, 10, 18);

        // 8-22: Portrait zooms 1 -> 2.4 toward hairline, brightness 1 -> 0.85
        tl.to(
          proxy,
          {
            s0: STAGES[0].zoomTo,
            vig: 0.36,
            duration: 14,
            ease: "power2.inOut",
            onUpdate: () => {
              applyStageTransform(0, proxy.s0);
              if (vignetteRef.current) {
                vignetteRef.current.style.opacity = String(proxy.vig);
              }
            },
          },
          8
        );
        if (stage1BrightnessRef.current) {
          tl.to(
            stage1BrightnessRef.current,
            { opacity: 0.15, duration: 14, ease: "power2.inOut" },
            8
          );
        }

        // 18-24: Crossfade portrait -> hairline (desktop gets subtle optical blur)
        if (layerWrapRefs.current[0]) {
          tl.to(
            layerWrapRefs.current[0],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            18
          );
        }
        if (layerWrapRefs.current[1]) {
          tl.fromTo(
            layerWrapRefs.current[1],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
            },
            {
              opacity: 1,
              ...(isMobileView ? {} : { filter: "blur(0px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            18
          );
        }

        // 24-30: Hairline holds; caption 02 in
        if (darkScrimRef.current) {
          tl.to(darkScrimRef.current, { opacity: 1, duration: 4 }, 22);
        }
        addCaption(1, 24, 36);

        // 30-42: Hairline zooms 1 -> 2.8 into lens
        tl.to(
          proxy,
          {
            s1: STAGES[1].zoomTo,
            vig: 0.5,
            duration: 12,
            ease: "power2.inOut",
            onUpdate: () => {
              applyStageTransform(1, proxy.s1);
              if (vignetteRef.current) {
                vignetteRef.current.style.opacity = String(proxy.vig);
              }
            },
          },
          30
        );

        // 38-44: Crossfade hairline -> scalp
        if (layerWrapRefs.current[1]) {
          tl.to(
            layerWrapRefs.current[1],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            38
          );
        }
        if (layerWrapRefs.current[2]) {
          tl.fromTo(
            layerWrapRefs.current[2],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
            },
            {
              opacity: 1,
              ...(isMobileView ? {} : { filter: "blur(0px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            38
          );
        }

        // 44-50: Scalp holds; caption 03 in
        addCaption(2, 44, 56);

        // 50-62: Scalp zooms 1 -> 2.6 into lens
        tl.to(
          proxy,
          {
            s2: STAGES[2].zoomTo,
            vig: 0.62,
            duration: 12,
            ease: "power2.inOut",
            onUpdate: () => {
              applyStageTransform(2, proxy.s2);
              if (vignetteRef.current) {
                vignetteRef.current.style.opacity = String(proxy.vig);
              }
            },
          },
          50
        );

        // 58-64: Crossfade scalp -> follicle
        if (layerWrapRefs.current[2]) {
          tl.to(
            layerWrapRefs.current[2],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            58
          );
        }
        if (layerWrapRefs.current[3]) {
          tl.fromTo(
            layerWrapRefs.current[3],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
            },
            {
              opacity: 1,
              ...(isMobileView ? {} : { filter: "blur(0px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            58
          );
        }

        // 64-70: Follicle holds; caption 04 in
        addCaption(3, 64, 76);

        // 70-82: Follicle zooms 1 -> 2.6 into lens
        tl.to(
          proxy,
          {
            s3: STAGES[3].zoomTo,
            vig: 0.72,
            duration: 12,
            ease: "power2.inOut",
            onUpdate: () => {
              applyStageTransform(3, proxy.s3);
              if (vignetteRef.current) {
                vignetteRef.current.style.opacity = String(proxy.vig);
              }
            },
          },
          70
        );

        // 78-84: Crossfade follicle -> anatomy, background deepens to dark
        if (layerWrapRefs.current[3]) {
          tl.to(
            layerWrapRefs.current[3],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            78
          );
        }
        if (layerWrapRefs.current[4]) {
          tl.fromTo(
            layerWrapRefs.current[4],
            {
              opacity: 0,
              ...(isMobileView ? {} : { filter: "blur(4px)" }),
            },
            {
              opacity: 1,
              ...(isMobileView ? {} : { filter: "blur(0px)" }),
              duration: 6,
              ease: "power2.inOut",
            },
            78
          );
        }

        // 82-90: Anatomy pulls back 1.35 -> 1 (power2.out)
        tl.to(
          proxy,
          {
            s4: 1,
            vig: 0.28,
            duration: 8,
            ease: "power2.out",
            onUpdate: () => {
              applyStageTransform(4, proxy.s4);
              if (vignetteRef.current) {
                vignetteRef.current.style.opacity = String(proxy.vig);
              }
            },
          },
          82
        );

        // Stage 5 caption (84 -> 100)
        addCaption(4, 84);

        // 84-98: Depth gauge and 8 anatomy labels reveal (desktop staggered; mobile all together)
        if (depthGaugeWrapRef.current) {
          tl.fromTo(
            depthGaugeWrapRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 3 },
            10
          );
        }

        const validLabels = anatomyLabelRefs.current.filter(Boolean);
        const validPointers = anatomyPointerRefs.current.filter(Boolean);

        if (anatomyListWrapRef.current) {
          tl.fromTo(
            anatomyListWrapRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 2 },
            83.5
          );
        }

        if (isMobileView) {
          if (validLabels.length) {
            tl.fromTo(
              validLabels,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 3, ease: "power2.out" },
              84
            );
          }
          if (validPointers.length) {
            tl.fromTo(
              validPointers,
              { opacity: 0 },
              { opacity: 1, duration: 3 },
              84
            );
          }
        } else {
          // Stagger 0.35s proportional timing across 84..96 so all 8 appear cleanly before 100
          validLabels.forEach((node, idx) => {
            const at = 84 + idx * 1.15;
            tl.fromTo(
              node,
              { opacity: 0, x: -12 },
              { opacity: 1, x: 0, duration: 2.2, ease: "power3.out" },
              at
            );
          });
          validPointers.forEach((ptr, idx) => {
            const at = 84 + idx * 1.15;
            tl.fromTo(ptr, { opacity: 0 }, { opacity: 1, duration: 2.2 }, at);
          });
        }

        // Pad timeline strictly to 100 so hold 96..100 stays open before release
        tl.to({}, { duration: 1 }, 99);

        // Cream curtain gentle parallax entry after pin releases
        if (curtainRef.current) {
          gsap.fromTo(
            curtainRef.current,
            { y: 28 },
            {
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: curtainRef.current,
                start: "top bottom",
                end: "top 75%",
                scrub: true,
              },
            }
          );
        }
      }, containerRef);

      revertFn = () => ctx.revert();
    }

    setupTimeline();

    return () => {
      cancelled = true;
      setPinnedScrollActive(false);
      revertFn?.();
      scrollTriggerRef.current = null;
    };
  }, [usePinnedStory, setPinnedScrollActive]);

  const handleDotClick = (idx: number) => {
    const navItem = siteData.scrollStory.progressNav[idx];
    if (!navItem) return;

    if (usePinnedStory && scrollTriggerRef.current) {
      const st = scrollTriggerRef.current;
      const y = st.start + (st.end - st.start) * navItem.targetProgress;
      scrollToTarget(y);
    } else {
      const el = document.getElementById(`story-card-${navItem.id}`);
      if (el) scrollToTarget(el);
    }
  };

  // Reduced-motion fallback: zero pin, zero zoom, 5 stacked full-width cards + anatomy labels
  if (isReady && prefersReducedMotion) {
    return (
      <section
        key="reduced-motion-story"
        aria-label="Hair and scalp scroll story"
        className="bg-[#120D0A] text-[#FBF8F3]"
      >
        <div className="bg-[#FBF8F3] px-6 pb-14 pt-28 text-[#1B1612] sm:px-8">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <HeroCopyBlock
                phrase={siteData.hero.rotatingPhrases[phraseIndex]}
                fading={false}
                onOpenVideo={() => setVideoModalOpen(true)}
                videoTriggerRef={videoTriggerRef}
              />
            </div>
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[28px] border border-[#1B1612]/10">
                <img
                  src="/assets/story/01-portrait.webp"
                  alt={siteData.hero.imageAlt}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
              <p className="mt-2 text-right text-[11px] text-[#1B1612]/65">
                {siteData.hero.illustrativeCaption}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl space-y-12 px-6 py-16 sm:px-8">
          {STAGES.map((stage, idx) => {
            const cap = siteData.scrollStory.stages[idx];
            return (
              <article
                key={stage.id}
                id={`story-card-${stage.id}`}
                className="overflow-hidden rounded-[24px] border border-[#E7B58C]/20 bg-[#1B1612]"
              >
                <div className="relative aspect-[16/9] w-full">
                  <img
                    src={`/assets/story/${stage.img}.webp`}
                    alt={siteData.hero.imageAlt}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-4 top-4 rounded-full border border-[#E7B58C]/35 bg-[#120D0A]/85 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-[#E7B58C]">
                    {cap.counter}
                  </span>
                </div>
                <div className="p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-medium sm:text-3xl">
                    {cap.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#FBF8F3]/80">{cap.line}</p>

                  {idx === 4 && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {siteData.scrollStory.anatomyLabels.map((lbl) => (
                        <div
                          key={lbl.name}
                          className="rounded-2xl border border-[#E7B58C]/20 bg-[#120D0A]/70 p-3.5"
                        >
                          <p className="text-xs font-semibold text-[#E7B58C]">
                            {lbl.name}
                          </p>
                          <p className="mt-1 text-xs text-[#FBF8F3]/75">
                            {lbl.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="rounded-t-[48px] bg-[#FBF8F3] pt-14" />
        <HeroVideoModal
          open={videoModalOpen}
          onClose={() => setVideoModalOpen(false)}
          returnFocusRef={videoTriggerRef}
        />
      </section>
    );
  }

  return (
    <section
      key="pinned-scroll-story"
      ref={containerRef}
      aria-label="Hair and scalp scroll story"
      className="relative bg-[#120D0A]"
    >
      {/* Far-right 5-dot Progress Nav (upper-right band, zero collision with lower-right Depth Gauge) */}
      <nav
        aria-label="Scroll story stages"
        className={`fixed right-4 top-[28%] z-40 hidden flex-col items-end gap-3.5 transition-opacity duration-300 md:flex lg:right-6 ${
          inStory ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {siteData.scrollStory.progressNav.map((dot, idx) => {
          const isActive = activeStage === idx;
          return (
            <button
              key={dot.id}
              type="button"
              onClick={() => handleDotClick(idx)}
              aria-label={`Scroll to ${dot.label}`}
              aria-current={isActive ? "step" : undefined}
              className="group flex items-center gap-2.5 py-0.5"
            >
              <span className="pointer-events-none translate-x-2 rounded-full border border-[#E7B58C]/35 bg-[#1B1612]/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FBF8F3] opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                {dot.label}
              </span>
              <span
                className={`block h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
                  isActive
                    ? "scale-150 border-[#E7B58C] bg-[#A44E24] ring-4 ring-[#A44E24]/30 shadow-[0_0_16px_rgba(164,78,36,0.9)]"
                    : "border-[#FBF8F3]/60 bg-[#1B1612]/60 group-hover:border-[#E7B58C] group-hover:bg-[#A44E24]"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Isolated sole-child pin host so GSAP .pin-spacer never collides with React DOM */}
      <div key="pin-host" className="relative">
        <div
          ref={pinnedRef}
          className="relative h-screen w-full overflow-hidden bg-[#120D0A]"
        >
          {/* 5 Stacked Full-Viewport Layers (native <picture> avoids double-fetching desktop images on mobile) */}
          {STAGES.map((stage, idx) => {
            const isAnatomy = idx === 4;

            return (
              <div
                key={stage.id}
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                style={{ zIndex: 10 + idx }}
              >
                <div
                  ref={(el) => {
                    layerWrapRefs.current[idx] = el;
                  }}
                  className="relative shrink-0 will-change-transform"
                  style={{
                    width: `max(100vw, calc(100vh * ${STORY_ASPECT}))`,
                    height: `max(100vh, calc(100vw / ${STORY_ASPECT}))`,
                    opacity: idx === 0 ? 1 : 0,
                  }}
                >
                  <picture className="block h-full w-full">
                    <source
                      media="(min-width: 768px)"
                      srcSet={`/assets/story/${stage.img}.webp`}
                    />
                    <img
                      ref={(el) => {
                        layerImgRefs.current[idx] = el;
                      }}
                      src={`/assets/story/${stage.img}-m.webp`}
                      alt={siteData.hero.imageAlt}
                      loading={idx <= 1 ? "eager" : "lazy"}
                      fetchPriority={idx === 0 ? "high" : undefined}
                      className="h-full w-full select-none object-cover"
                    />
                  </picture>

                  {/* Stage 1 brightness darkening overlay (1 -> 0.85 during zoom) */}
                  {idx === 0 && (
                    <div
                      ref={stage1BrightnessRef}
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#120D0A] opacity-0"
                    />
                  )}

                  {/* Stage 5 Copper Pointer Lines & Dots locked to exact image [x, y] coordinates */}
                  {isAnatomy && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
                    >
                      {siteData.scrollStory.anatomyLabels.map((lbl, lIdx) => {
                        const startX = 25.5;
                        const startY = 33.5 + lIdx * 5.2;
                        return (
                          <g
                            key={lbl.name}
                            ref={(el) => {
                              anatomyPointerRefs.current[lIdx] = el;
                            }}
                            style={{ opacity: 0 }}
                          >
                            <polyline
                              points={`${startX},${startY} ${Math.min(startX + 7, lbl.x - 4)},${lbl.y} ${lbl.x},${lbl.y}`}
                              fill="none"
                              stroke="#A44E24"
                              strokeOpacity="0.85"
                              strokeWidth="0.16"
                            />
                            <circle
                              cx={lbl.x}
                              cy={lbl.y}
                              r="0.52"
                              fill="#A44E24"
                              stroke="#E7B58C"
                              strokeWidth="0.18"
                            />
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              </div>
            );
          })}

          {/* Subtle progressive vignette */}
          <div
            ref={vignetteRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              opacity: 0.08,
              background:
                "radial-gradient(circle at 50% 50%, transparent 35%, rgba(18,13,10,0.92) 100%)",
            }}
          />

          {/* Dark gradient scrim ensuring >= 4.5:1 caption contrast on Stages 2-5 */}
          <div
            ref={darkScrimRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(18,13,10,0.9) 0%, rgba(18,13,10,0.6) 38%, rgba(18,13,10,0) 72%), linear-gradient(0deg, rgba(18,13,10,0.88) 0%, rgba(18,13,10,0.35) 38%, rgba(18,13,10,0) 65%)",
            }}
          />

          {/* Stage 1 Hero Copy (Left beige area on desktop; compact bottom dock on mobile so portrait face/hairline stay clear) */}
          <div
            ref={heroCopyRef}
            className="relative z-30 mx-auto grid h-full max-w-7xl items-end px-4 pb-20 pt-20 sm:px-8 md:items-center md:pb-0 md:pt-16 lg:grid-cols-12"
          >
            <div className="rounded-[24px] bg-[#FBF8F3]/92 p-4 shadow-lg backdrop-blur-md md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none lg:col-span-6">
              <HeroCopyBlock
                phrase={siteData.hero.rotatingPhrases[phraseIndex]}
                fading={phraseFading}
                onOpenVideo={() => setVideoModalOpen(true)}
                videoTriggerRef={videoTriggerRef}
              />
            </div>
          </div>

          <p
            ref={heroPortraitCaptionRef}
            className="pointer-events-none absolute bottom-4 left-4 z-30 rounded-full bg-[#FBF8F3]/80 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#1B1612]/75 sm:left-8 md:bg-transparent md:px-0"
          >
            {siteData.hero.illustrativeCaption}
          </p>

          {/* Stages 1–5 Captions pinned strictly to left column (max 420px) */}
          <div className="pointer-events-none absolute inset-0 z-30 mx-auto max-w-7xl px-4 sm:px-8">
            {siteData.scrollStory.stages.map((cap, idx) => (
              <div
                key={cap.id}
                ref={(el) => {
                  captionRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className={`absolute left-4 right-4 max-w-[420px] text-[#FBF8F3] sm:left-8 sm:right-auto ${
                  idx === 4 ? "top-20 md:top-[76px]" : "bottom-12 md:bottom-14"
                }`}
              >
                <div className="rounded-2xl bg-[#120D0A]/70 p-4 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none">
                  <div
                    data-line
                    className="inline-flex items-center gap-2.5 rounded-full border border-[#E7B58C]/35 bg-[#120D0A]/85 px-3.5 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#E7B58C] backdrop-blur-md"
                  >
                    <span>{cap.counter}</span>
                  </div>
                  <h2
                    data-line
                    className="mt-2.5 font-display text-2xl font-medium leading-tight sm:text-4xl lg:text-[40px]"
                  >
                    {cap.title}
                  </h2>
                  <p
                    data-line
                    className="mt-2 text-sm leading-relaxed text-[#FBF8F3]/90 sm:text-base"
                  >
                    {cap.line}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Stage 5 Anatomy Labels: hidden until Stage 5; clears WhatsApp FAB on mobile; clears Caption 05 on desktop */}
          <ul
            ref={anatomyListWrapRef}
            aria-label="Follicle anatomical structures"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-4 bottom-20 z-30 grid grid-cols-2 gap-1.5 rounded-[18px] border border-[#E7B58C]/25 bg-[#120D0A]/92 p-2.5 backdrop-blur-md md:inset-x-auto md:bottom-auto md:left-8 md:top-[285px] md:grid-cols-1 md:gap-1.5 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none"
          >
            {siteData.scrollStory.anatomyLabels.map((lbl, idx) => (
              <li
                key={lbl.name}
                ref={(el) => {
                  anatomyLabelRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className="flex items-start gap-2 rounded-xl border border-[#E7B58C]/15 bg-[#1B1612]/85 px-2.5 py-1 md:max-w-[290px] md:border-[#E7B58C]/25 md:px-3 md:py-1.5"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A44E24] ring-2 ring-[#E7B58C]/40" />
                <div>
                  <p className="text-[11px] font-semibold leading-tight text-[#FBF8F3] md:text-xs">
                    {lbl.name}
                  </p>
                  <p className="text-[10px] leading-snug text-[#FBF8F3]/75 md:text-[11px]">
                    {lbl.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* Depth Gauge ("how to read the depth") at lower-right with zero collision with upper-right 5-dot nav */}
          <aside
            ref={depthGaugeWrapRef}
            aria-label="Depth gauge"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute bottom-8 right-4 z-30 hidden flex-col items-end rounded-2xl border border-[#E7B58C]/20 bg-[#120D0A]/80 px-3.5 py-3 backdrop-blur-md md:flex lg:right-6"
          >
            <span className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E7B58C]/90">
              {siteData.scrollStory.depthGauge.title}
            </span>
            <div className="relative flex flex-col justify-between gap-4 border-r border-[#FBF8F3]/20 pr-3.5 text-right">
              {/* Moving copper depth indicator */}
              <span
                aria-hidden="true"
                className="absolute -right-[4.5px] h-2.5 w-2.5 rounded-full border border-[#FBF8F3] bg-[#A44E24] shadow-[0_0_12px_rgba(164,78,36,0.9)] transition-all duration-150"
                style={{ top: `calc(${depthPct}% - 5px)` }}
              />
              {siteData.scrollStory.depthGauge.markers.map((m, idx) => {
                const markerPct = idx * 25;
                const isNear = Math.abs(depthPct - markerPct) < 16;
                return (
                  <span
                    key={m.id}
                    className={`text-[10px] font-medium tracking-wider transition-colors duration-200 ${
                      isNear ? "text-[#FBF8F3]" : "text-[#FBF8F3]/45"
                    }`}
                  >
                    {m.label}
                  </span>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      {/* Curtain Transition: Rounded-top 48px cream panel */}
      <div
        ref={curtainRef}
        className="relative z-30 rounded-t-[48px] bg-[#FBF8F3] pt-14 shadow-[0_-24px_60px_rgba(18,13,10,0.35)] will-change-transform"
      />
      <HeroVideoModal
        open={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        returnFocusRef={videoTriggerRef}
      />
    </section>
  );
}

function HeroCopyBlock({
  phrase,
  fading,
  onOpenVideo,
  videoTriggerRef,
}: {
  phrase: string;
  fading: boolean;
  onOpenVideo: () => void;
  videoTriggerRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A44E24]">
        {siteData.hero.eyebrow}
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium leading-[1.08] text-[#1B1612] sm:text-5xl md:mt-4 lg:text-6xl">
        {siteData.hero.headingLine1}
        <span className="mt-1.5 block text-[#1B1612]/90 md:mt-2">
          {siteData.hero.headingLine2Prefix}{" "}
          <span
            className={`inline-block italic text-[#A44E24] transition-[opacity,filter,transform] duration-400 ease-in-out ${
              fading
                ? "-translate-y-1 opacity-0 blur-[6px]"
                : "translate-y-0 opacity-100 blur-0"
            }`}
          >
            {phrase}
          </span>
        </span>
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#1B1612]/80 md:mt-6 md:text-base">
        {siteData.hero.subcopy}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-4 md:mt-8">
        <MagneticButton
          href={siteData.navigation.ctaHref}
          className="bg-[#1B1612] px-7 py-3.5 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
        >
          {siteData.navigation.ctaLabel}
          <span aria-hidden="true">→</span>
        </MagneticButton>

        <div className="flex flex-col">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B1612]/65">
            {siteData.hero.consultationLabel}
          </span>
          <a
            href={siteData.contact.phoneHref}
            className="text-sm font-semibold text-[#A44E24] hover:underline"
          >
            {siteData.contact.phoneDisplay}
          </a>
        </div>
      </div>

      <button
        ref={videoTriggerRef}
        type="button"
        onClick={onOpenVideo}
        className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#1B1612]/80 transition-colors hover:text-[#A44E24] md:mt-5 md:text-sm"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#A44E24]/40 bg-[#FBF8F3] text-[#A44E24]">
          <svg
            width="9"
            height="9"
            viewBox="0 0 12 12"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M3 1.8L10.2 6L3 10.2V1.8Z" />
          </svg>
        </span>
        <span className="underline decoration-[#1B1612]/25 underline-offset-4">
          Watch how a procedure works
        </span>
      </button>
    </div>
  );
}
