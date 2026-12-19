"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileWhatsAppFab } from "@/components/MobileWhatsAppFab";
import { ScalpCheckPopup } from "@/components/ScalpCheckPopup";

/**
 * Wraps pages with public navigation, footer, smooth scrolling, and popups,
 * while giving /admin routes an isolated workspace chrome.
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <SmoothScrollProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#1B1612] focus:px-4 focus:py-2 focus:text-sm focus:text-[#FBF8F3]"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <Footer />
      <MobileWhatsAppFab />
      <ScalpCheckPopup />
    </SmoothScrollProvider>
  );
}
