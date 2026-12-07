"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { siteData } from "@/data/site";
import { MagneticButton } from "@/components/MagneticButton";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-[#1B1612]/10 bg-[#FBF8F3]/95 py-2.5 backdrop-blur-md shadow-[0_4px_24px_-12px_rgba(27,22,18,0.12)]"
          : "border-b border-[#1B1612]/6 bg-[#FBF8F3]/85 py-4 backdrop-blur-md md:py-5"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:px-8">
        <Link
          href="/"
          className="whitespace-nowrap font-display text-xl font-medium tracking-tight text-[#1B1612] sm:text-2xl"
          aria-label="Mister Hair Home"
        >
          <span>{siteData.brand.prefix}</span>{" "}
          <span className="text-[#A44E24]">{siteData.brand.accent}</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {siteData.navigation.header.map((item) => {
            const isActive =
              item.href !== "/#about" &&
              (pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href)));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors duration-200 hover:text-[#A44E24] ${
                  isActive ? "text-[#A44E24]" : "text-[#1B1612]/80"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <MagneticButton
            href={siteData.navigation.ctaHref}
            className="inline-flex whitespace-nowrap bg-[#1B1612] px-3.5 py-2 text-xs font-medium text-[#FBF8F3] hover:bg-[#A44E24] sm:px-5 sm:py-2.5 sm:text-sm"
          >
            {siteData.navigation.ctaLabel}
          </MagneticButton>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1B1612]/15 bg-[#FBF8F3]/90 text-[#1B1612] sm:h-10 sm:w-10 lg:hidden"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <path
                  d="M4 4L14 14M14 4L4 14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2.5 5.5H15.5M2.5 9H15.5M2.5 12.5H15.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="border-b border-[#1B1612]/10 bg-[#FBF8F3] px-6 pb-8 pt-4 shadow-lg lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
              {siteData.navigation.header.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-base font-medium text-[#1B1612] transition-colors hover:bg-[#F3EBDF]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href={siteData.navigation.ctaHref}
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-[#A44E24] px-6 py-3 text-sm font-semibold text-[#FBF8F3]"
              >
                {siteData.navigation.ctaLabel}
              </Link>
              <a
                href={siteData.contact.phoneHref}
                className="mt-1 text-center text-sm font-medium text-[#1B1612]/75 underline underline-offset-4"
              >
                Call {siteData.contact.phoneDisplay}
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
