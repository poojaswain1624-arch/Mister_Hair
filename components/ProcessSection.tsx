"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { siteData } from "@/data/site";
import { useMotionEnvironment } from "@/components/SmoothScrollProvider";
import { RevealOnScroll } from "@/components/RevealOnScroll";

// AI-generated clip. Replace with real clinic footage when available.

const VIDEO_DURATION = 10;

interface NetworkInfo {
  saveData?: boolean;
  effectiveType?: string;
}

export function ProcessSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoCardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const { prefersReducedMotion } = useMotionEnvironment();

  const [shouldLoadSources, setShouldLoadSources] = useState(false);
  const [isVisibleForPlay, setIsVisibleForPlay] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [isConstrainedNetwork, setIsConstrainedNetwork] = useState(false);
  const [lineVisible, setLineVisible] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Detect Save-Data or slow 2g/3g connections
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: NetworkInfo };
    const conn = nav.connection;
    if (!conn) return;
    const check = () => {
      const slow =
        Boolean(conn.saveData) ||
        conn.effectiveType === "slow-2g" ||
        conn.effectiveType === "2g" ||
        conn.effectiveType === "3g";
      setIsConstrainedNetwork(slow);
    };
    check();
  }, []);

  // Lazy-load video sources within 300px of viewport + trigger mobile/fallback scroll line
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoadSources(true);
      setLineVisible(true);
      return;
    }

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadSources(true);
          setLineVisible(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );

    loadObserver.observe(el);
    return () => loadObserver.disconnect();
  }, []);

  // Play only when video card is >= 40% visible; pause when out of view
  useEffect(() => {
    const card = videoCardRef.current;
    if (!card || typeof IntersectionObserver === "undefined") return;

    const playObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsVisibleForPlay(entry.intersectionRatio >= 0.4);
      },
      { threshold: [0, 0.4, 0.75] }
    );

    playObserver.observe(card);
    return () => playObserver.disconnect();
  }, []);

  const canAutoplay = !prefersReducedMotion && !isConstrainedNetwork;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoadSources) return;

    if (isVisibleForPlay && canAutoplay && !userPaused) {
      video.muted = true;
      const p = video.play();
      if (p && typeof p.then === "function") {
        p.then(() => setIsPlaying(true)).catch(() => {
          setIsPlaying(false);
        });
      }
    } else if (!isVisibleForPlay || userPaused || !canAutoplay) {
      if (!video.paused) {
        video.pause();
      }
      setIsPlaying(false);
    }
  }, [isVisibleForPlay, canAutoplay, userPaused, shouldLoadSources]);

  // Smooth step sync via timeupdate + requestAnimationFrame while playing
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncTime = () => {
      setCurrentTime(video.currentTime % VIDEO_DURATION);
    };

    video.addEventListener("timeupdate", syncTime);

    let rafId = 0;
    const tick = () => {
      if (!video.paused) {
        setCurrentTime(video.currentTime % VIDEO_DURATION);
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      video.removeEventListener("timeupdate", syncTime);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!shouldLoadSources) {
      setShouldLoadSources(true);
    }

    if (video.paused) {
      setUserPaused(false);
      video.muted = true;
      // Wait microtask if sources just attached
      requestAnimationFrame(() => {
        video.load();
        const p = video.play();
        if (p && typeof p.then === "function") {
          p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }
      });
    } else {
      setUserPaused(true);
      video.pause();
      setIsPlaying(false);
    }
  }, [shouldLoadSources]);

  const handleStepClick = useCallback(
    (startTime: number) => {
      const video = videoRef.current;
      setCurrentTime(startTime);
      if (!video) return;

      if (!shouldLoadSources) {
        setShouldLoadSources(true);
      }

      const seekAndPlay = () => {
        try {
          video.currentTime = startTime;
        } catch {
          // Ignore if metadata not ready yet
        }
        if (canAutoplay || !userPaused) {
          setUserPaused(false);
          video.muted = true;
          const p = video.play();
          if (p && typeof p.then === "function") {
            p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
          }
        }
      };

      if (video.readyState >= 1) {
        seekAndPlay();
      } else {
        video.addEventListener("loadedmetadata", seekAndPlay, { once: true });
        video.load();
      }
    },
    [shouldLoadSources, canAutoplay, userPaused]
  );

  // Determine active step index from video.currentTime
  const activeStepIndex = Math.max(
    0,
    siteData.process.findIndex(
      (s, i) =>
        currentTime >= s.startTime &&
        (currentTime < s.endTime || i === siteData.process.length - 1)
    )
  );

  const showPosterPlayOverlay =
    (!canAutoplay && !isPlaying) || (userPaused && !isPlaying);

  return (
    <section
      id="process"
      ref={sectionRef}
      className="border-t border-[#1B1612]/8 bg-[#FBF8F3] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]">
            PATIENT PATHWAY
          </p>
          <h2 className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl">
            Four unhurried stages from scan to mature growth.
          </h2>
        </RevealOnScroll>

        <div className="mt-12 grid items-start gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12">
          {/* Right on Desktop, Top on Mobile: Sticky 16:9 Silent Video Card */}
          <div
            ref={videoCardRef}
            className="order-1 lg:order-2 lg:col-span-7 lg:sticky lg:top-[120px]"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-[24px] border border-[#E9DFD2] bg-[#1B1612] shadow-[0_24px_60px_-24px_rgba(27,22,18,0.2)]">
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
                {shouldLoadSources && (
                  <>
                    <source
                      src="/assets/video/process-720.webm"
                      type="video/webm"
                    />
                    <source
                      src="/assets/video/process-720.mp4"
                      type="video/mp4"
                      media="(min-width: 768px)"
                    />
                    <source
                      src="/assets/video/process-480.mp4"
                      type="video/mp4"
                    />
                  </>
                )}
              </video>

              {/* Center Play overlay when reduced-motion, Save-Data, slow connection, or paused */}
              {showPosterPlayOverlay && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label="Play illustrative process video"
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-[#E7B58C]/40 bg-[#1B1612]/85 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FBF8F3] backdrop-blur-md transition-colors hover:bg-[#A44E24]"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M4 2.5L13.5 8L4 13.5V2.5Z" />
                  </svg>
                  <span>Play</span>
                </button>
              )}

              {/* Bottom-right 44px accessible Pause/Play toggle */}
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={
                  isPlaying ? "Pause process video" : "Play process video"
                }
                className="absolute bottom-3.5 right-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#FBF8F3]/25 bg-[#1B1612]/80 text-[#FBF8F3] backdrop-blur-md transition-colors hover:border-[#E7B58C] hover:bg-[#A44E24]"
              >
                {isPlaying ? (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="3.5" y="2.5" width="3" height="11" rx="0.8" />
                    <rect x="9.5" y="2.5" width="3" height="11" rx="0.8" />
                  </svg>
                ) : (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M4.5 2.5L13 8L4.5 13.5V2.5Z" />
                  </svg>
                )}
              </button>
            </div>

            <p className="mt-3 text-xs text-[#1B1612]/65">
              Illustrative visualisation of the process. Not an actual patient or doctor.
            </p>
          </div>

          {/* Left on Desktop, Below on Mobile: 4 Synced Clickable Steps */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            {/* Scroll-drawn horizontal line preserved for mobile and fallback */}
            <div
              aria-hidden="true"
              className="mb-6 h-[1px] w-full bg-[#1B1612]/12 lg:hidden"
            >
              <div
                className="h-full w-full origin-left bg-[#A44E24] transition-transform duration-1000 ease-out will-change-transform"
                style={{
                  transform:
                    lineVisible || prefersReducedMotion
                      ? "scaleX(1)"
                      : "scaleX(0)",
                }}
              />
            </div>

            <div className="space-y-4">
              {siteData.process.map((step, idx) => {
                const isActive = idx === activeStepIndex;
                const slotDuration = Math.max(0.1, step.endTime - step.startTime);
                const slotProgress = isActive
                  ? Math.max(
                      0,
                      Math.min(1, (currentTime - step.startTime) / slotDuration)
                    )
                  : idx < activeStepIndex
                  ? 1
                  : 0;

                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => handleStepClick(step.startTime)}
                    aria-current={isActive ? "step" : undefined}
                    className={`group block w-full rounded-[22px] border p-5 text-left transition-opacity duration-300 sm:p-6 ${
                      isActive
                        ? "border-[#A44E24]/35 bg-[#F3EBDF]/75 opacity-100"
                        : "border-[#1B1612]/10 bg-[#F3EBDF]/35 opacity-55 hover:opacity-85"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-display text-lg font-medium ${
                            isActive ? "text-[#A44E24]" : "text-[#1B1612]/70"
                          }`}
                        >
                          {step.number}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                          {step.subtitle}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#1B1612]/60">
                        {step.duration}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-medium text-[#1B1612]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1B1612]/75">
                      {step.description}
                    </p>

                    {/* Thin copper progress bar filling across this step's time slot */}
                    <div className="mt-4 h-[2px] w-full overflow-hidden rounded-full bg-[#1B1612]/10">
                      <div
                        className="h-full w-full origin-left bg-[#A44E24] transition-transform duration-100 will-change-transform"
                        style={{
                          transform: `scaleX(${isActive ? slotProgress : 0})`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
