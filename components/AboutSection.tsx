"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteData } from "@/data/site";
import { useMotionEnvironment } from "@/components/SmoothScrollProvider";

function ReassuranceIcon({ id }: { id: string }) {
  if (id === "privacy") {
    return (
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[#A44E24]"
      >
        <rect
          x="3"
          y="7"
          width="10"
          height="6.5"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M5.25 7V5.25a2.75 2.75 0 1 1 5.5 0V7"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#A44E24]"
    >
      <rect
        x="2"
        y="4"
        width="8.5"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M10.5 6.8 14 4.8v6.4l-3.5-2"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AboutSection() {
  const { about } = siteData;
  const { prefersReducedMotion } = useMotionEnvironment();
  const topSectionRef = useRef<HTMLDivElement | null>(null);
  const diagramRef = useRef<HTMLDivElement | null>(null);
  const [entered, setEntered] = useState(false);
  const [diagramEntered, setDiagramEntered] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setEntered(true);
      setDiagramEntered(true);
      return;
    }

    const observers: IntersectionObserver[] = [];

    if (topSectionRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setEntered(true);
            obs.disconnect();
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
      );
      obs.observe(topSectionRef.current);
      observers.push(obs);
    }

    if (diagramRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setDiagramEntered(true);
            obs.disconnect();
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
      );
      obs.observe(diagramRef.current);
      observers.push(obs);
    }

    return () => observers.forEach((obs) => obs.disconnect());
  }, []);

  const revealBlock = (delayMs: number): React.CSSProperties =>
    prefersReducedMotion
      ? {
          opacity: entered ? 1 : 0,
          transition: `opacity 400ms ease ${delayMs}ms`,
        }
      : {
          opacity: entered ? 1 : 0,
          transform: entered ? "translateY(0)" : "translateY(18px)",
          transition: `opacity 650ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 650ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        };

  const revealDiagramCard = (delayMs: number): React.CSSProperties =>
    prefersReducedMotion
      ? {
          opacity: diagramEntered ? 1 : 0,
          transition: `opacity 400ms ease ${delayMs}ms`,
        }
      : {
          opacity: diagramEntered ? 1 : 0,
          transform: diagramEntered ? "translateY(0)" : "translateY(14px)",
          transition: `opacity 600ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 600ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        };

  const lineDrawStyle = (delayMs = 0): React.CSSProperties =>
    prefersReducedMotion
      ? {
          strokeDasharray: 1,
          strokeDashoffset: 0,
          opacity: diagramEntered ? 1 : 0,
          transition: `opacity 350ms ease ${delayMs}ms`,
        }
      : {
          strokeDasharray: 1,
          strokeDashoffset: diagramEntered ? 0 : 1,
          transition: `stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        };

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative border-t border-[#1B1612]/8 bg-[#FBF8F3] py-20 text-[#1B1612] sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        {/* Top Two-Column Card Grid */}
        <div
          ref={topSectionRef}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10"
        >
          {/* Left Column (Cols 1-5): Consultation Photo Card + Care Standards Card */}
          <div className="relative flex flex-col gap-6 lg:col-span-5">
            {/* Subtle 3% architectural grid texture scoped strictly behind left column */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[32px]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(27,22,18,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(27,22,18,0.03) 1px, transparent 1px)",
                backgroundSize: "26px 26px",
                maskImage:
                  "radial-gradient(ellipse at center, black 55%, transparent 98%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse at center, black 55%, transparent 98%)",
              }}
            />

            {/* Card 1: Consultation Photography Plate */}
            <figure className="relative rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/65 p-3.5 shadow-[0_18px_42px_-26px_rgba(27,22,18,0.22)] sm:p-4">
              <div className="relative p-1.5 sm:p-2">
                {/* 18px Copper corner ticks hugging the photo frame */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-[18px] w-[18px] border-l-[1.5px] border-t-[1.5px] border-[#A44E24]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 h-[18px] w-[18px] border-b-[1.5px] border-r-[1.5px] border-[#A44E24]"
                />

                <div
                  className="relative aspect-[5/4] w-full overflow-hidden rounded-[18px] border border-[#1B1612]/10 bg-[#F3EBDF] md:max-lg:aspect-[16/10]"
                  style={
                    prefersReducedMotion
                      ? {
                          opacity: entered ? 1 : 0,
                          transition: "opacity 450ms ease",
                        }
                      : {
                          clipPath: entered
                            ? "inset(0% 0% 0% 0% round 18px)"
                            : "inset(100% 0% 0% 0% round 18px)",
                          transition:
                            "clip-path 850ms cubic-bezier(0.22, 1, 0.36, 1)",
                        }
                  }
                >
                  <Image
                    src={about.image.src}
                    alt={about.image.alt}
                    fill
                    sizes="(min-width: 1024px) 490px, (min-width: 768px) 680px, 100vw"
                    className="object-cover object-center will-change-transform"
                    style={
                      prefersReducedMotion
                        ? undefined
                        : {
                            transform: entered ? "scale(1)" : "scale(1.04)",
                            transition:
                              "transform 850ms cubic-bezier(0.22, 1, 0.36, 1)",
                          }
                    }
                  />
                </div>
              </div>

              <figcaption
                className="mt-2.5 flex items-center justify-between gap-2 px-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5046]"
                style={revealBlock(140)}
              >
                <span>{about.image.figCaption}</span>
                <span className="text-[#A44E24]">Doctor-led exam</span>
              </figcaption>
            </figure>

            {/* Card 2: Dark Care Standards Card balancing the left column */}
            <div
              className="relative flex flex-1 flex-col justify-between rounded-[24px] border border-[#E7B58C]/20 bg-[#1B1612] p-6 text-[#FBF8F3] shadow-[0_20px_50px_-24px_rgba(27,22,18,0.4)] sm:p-7"
              style={revealBlock(220)}
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#E7B58C]">
                  {about.careCard.eyebrow}
                </p>
                <h3 className="mt-2.5 font-serif text-xl font-normal leading-snug text-[#FBF8F3] sm:text-2xl">
                  {about.careCard.title}
                </h3>

                <ul className="mt-5 space-y-3.5 border-t border-[#FBF8F3]/10 pt-5">
                  {about.careCard.items.map((item) => (
                    <li key={item.label} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A44E24]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#FBF8F3]">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#FBF8F3]/70">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#FBF8F3]/10 pt-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#E7B58C]/85">
                  {about.careCard.footerNote}
                </span>
                <Link
                  href="/clinics"
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#FBF8F3] underline decoration-[#E7B58C]/50 underline-offset-4 transition-colors hover:text-[#E7B58C]"
                >
                  View clinics <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column (Cols 6-12): Clinical Charter Editorial + Principle Cards */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p
                className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#A44E24] sm:text-[12px]"
                style={revealBlock(0)}
              >
                {about.eyebrow}
              </p>

              <h2
                id="about-heading"
                className="mt-3 font-serif text-[clamp(32px,4vw,52px)] font-normal leading-[1.07] tracking-[-0.02em] text-[#1B1612]"
                style={revealBlock(70)}
              >
                {about.headingBefore}
                <em className="font-serif font-normal italic text-[#A44E24]">
                  {about.headingEmphasis}
                </em>
                {about.headingAfter}
              </h2>

              <p
                className="mt-4 max-w-[58ch] font-sans text-[16px] leading-[1.6] text-[#4E433A] sm:text-[17px]"
                style={revealBlock(140)}
              >
                {about.body}
              </p>

              <blockquote
                className="mt-5 rounded-[18px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 px-5 py-4 font-serif text-[20px] italic leading-[1.35] text-[#1B1612] sm:text-[22px]"
                style={revealBlock(200)}
              >
                <span
                  aria-hidden="true"
                  className="mr-2 font-mono text-xs not-italic uppercase tracking-[0.12em] text-[#A44E24]"
                >
                  —
                </span>
                {about.pullQuote}
              </blockquote>

              {/* Structured Principle Cards (01-03) */}
              <ol className="mt-6 space-y-3.5">
                {about.principles.map((item, idx) => (
                  <li
                    key={item.number}
                    tabIndex={0}
                    className="group relative rounded-[20px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-5 transition-all duration-300 hover:border-[#A44E24]/45 hover:bg-[#F3EBDF]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44E24]"
                    style={revealBlock(250 + idx * 70)}
                  >
                    <div className="flex items-start gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#A44E24]/30 bg-[#FBF8F3] font-mono text-[12px] font-medium text-[#A44E24] transition-colors group-hover:bg-[#A44E24] group-hover:text-[#FBF8F3]">
                        {item.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-serif text-[20px] font-medium leading-[1.25] text-[#1B1612] sm:text-[21px]">
                          {item.title}
                        </h3>
                        <p className="mt-1 font-sans text-[15px] leading-[1.55] text-[#52473E]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Footer Action & Reassurance Row */}
            <div
              className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B1612]/10 pt-6"
              style={revealBlock(460)}
            >
              <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#4E433A]">
                {about.reassurances.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1B1612]/10 bg-[#F3EBDF]/65 px-3.5 py-2"
                  >
                    <ReassuranceIcon id={item.id} />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>

              <Link
                href={about.cta.href}
                className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#1B1612] px-6 py-2.5 font-sans text-sm font-semibold text-[#FBF8F3] transition-colors hover:bg-[#A44E24] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A44E24]"
              >
                <span>{about.cta.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Full-Width Clinical Decision-Path Card Band */}
        <div
          ref={diagramRef}
          role="region"
          aria-label={about.diagram.ariaLabel}
          className="mt-12 rounded-[28px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 sm:mt-16 sm:p-8 lg:p-10"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[#1B1612]/10 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#A44E24]">
                {about.diagram.eyebrow}
              </p>
              <h3 className="mt-1.5 font-serif text-2xl font-normal text-[#1B1612] sm:text-3xl">
                {about.diagram.heading}
              </h3>
            </div>
            <p className="inline-flex self-start rounded-full border border-[#A44E24]/30 bg-[#FBF8F3] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#A44E24] sm:self-auto">
              {about.diagram.caption}
            </p>
          </div>

          {/* Connected Card Decision Flow */}
          <div className="mt-8 grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_52px_1fr_72px_1.15fr] lg:gap-0">
            {/* Stage 01 Card */}
            <div
              className="rounded-[20px] border border-[#1B1612]/12 bg-[#FBF8F3] p-5 shadow-xs"
              style={revealDiagramCard(0)}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full border-[1.5px] border-[#A44E24] bg-[#FBF8F3]"
                />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A44E24]">
                  {about.diagram.steps.consultation.tag}
                </span>
              </div>
              <p className="mt-2 font-serif text-xl font-medium text-[#1B1612]">
                {about.diagram.steps.consultation.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52473E]">
                {about.diagram.steps.consultation.detail}
              </p>
            </div>

            {/* Connector 1: Desktop horizontal / Mobile vertical */}
            <div className="flex items-center justify-center" aria-hidden="true">
              <svg
                viewBox="0 0 52 24"
                className="hidden h-6 w-full lg:block"
                fill="none"
              >
                <path
                  d="M 0 12 L 48 12"
                  pathLength={1}
                  stroke="#A44E24"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  style={lineDrawStyle(120)}
                />
                <circle cx="48" cy="12" r="2.5" fill="#A44E24" />
              </svg>
              <svg
                viewBox="0 0 24 32"
                className="h-8 w-6 lg:hidden"
                fill="none"
              >
                <path
                  d="M 12 0 L 12 28"
                  pathLength={1}
                  stroke="#A44E24"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  style={lineDrawStyle(120)}
                />
                <circle cx="12" cy="28" r="2.5" fill="#A44E24" />
              </svg>
            </div>

            {/* Stage 02 Card */}
            <div
              className="rounded-[20px] border border-[#A44E24]/35 bg-[#FBF8F3] p-5 shadow-xs"
              style={revealDiagramCard(160)}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full bg-[#A44E24]"
                />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A44E24]">
                  {about.diagram.steps.diagnosis.tag}
                </span>
              </div>
              <p className="mt-2 font-serif text-xl font-medium text-[#1B1612]">
                {about.diagram.steps.diagnosis.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52473E]">
                {about.diagram.steps.diagnosis.detail}
              </p>
            </div>

            {/* Connector 2: Desktop curved two-way fork / Mobile vertical branch */}
            <div className="flex items-center justify-center" aria-hidden="true">
              <svg
                viewBox="0 0 72 220"
                className="hidden h-[200px] w-full lg:block"
                fill="none"
              >
                <path
                  d="M 0 110 C 34 110, 34 52, 68 52"
                  pathLength={1}
                  stroke="#A44E24"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  style={lineDrawStyle(280)}
                />
                <path
                  d="M 0 110 C 34 110, 34 168, 68 168"
                  pathLength={1}
                  stroke="#A44E24"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  style={lineDrawStyle(280)}
                />
                <circle cx="68" cy="52" r="2.5" fill="#A44E24" />
                <circle cx="68" cy="168" r="2.5" fill="#A44E24" />
              </svg>
              <svg
                viewBox="0 0 120 32"
                className="h-8 w-32 lg:hidden"
                fill="none"
              >
                <path
                  d="M 60 0 L 60 16 M 24 16 L 96 16 M 24 16 L 24 28 M 96 16 L 96 28"
                  pathLength={1}
                  stroke="#A44E24"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={lineDrawStyle(260)}
                />
                <circle cx="24" cy="28" r="2.5" fill="#A44E24" />
                <circle cx="96" cy="28" r="2.5" fill="#A44E24" />
              </svg>
            </div>

            {/* Outcome Branches: Path A & Path B Cards */}
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              <div
                className="rounded-[20px] border border-[#1B1612]/12 bg-[#FBF8F3] p-5 shadow-xs"
                style={revealDiagramCard(340)}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5046]">
                  {about.diagram.steps.medical.tag}
                </p>
                <p className="mt-1.5 font-serif text-lg font-medium text-[#1B1612]">
                  {about.diagram.steps.medical.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#52473E]">
                  {about.diagram.steps.medical.detail}
                </p>
              </div>

              <div
                className="rounded-[20px] border border-[#A44E24]/35 bg-[#1B1612] p-5 text-[#FBF8F3] shadow-sm"
                style={revealDiagramCard(420)}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#E7B58C]">
                  {about.diagram.steps.surgical.tag}
                </p>
                <p className="mt-1.5 font-serif text-lg font-medium text-[#FBF8F3]">
                  {about.diagram.steps.surgical.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#FBF8F3]/75">
                  {about.diagram.steps.surgical.detail}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
