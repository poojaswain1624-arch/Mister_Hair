"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import {
  Building2,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Images,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareQuote,
  Stethoscope,
  Syringe,
  Users,
  X,
} from "lucide-react";

const NAV_LINKS: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact: boolean;
  requiredAny?: string[];
}[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    href: "/admin/blogs",
    label: "Blogs",
    icon: FileText,
    exact: false,
    requiredAny: ["blogs:read"],
  },
  {
    href: "/admin/pages",
    label: "Pages",
    icon: Layers,
    exact: false,
    requiredAny: ["pages:read"],
  },
  {
    href: "/admin/treatments",
    label: "Treatments",
    icon: Syringe,
    exact: false,
    requiredAny: ["services:read"],
  },
  {
    href: "/admin/doctors",
    label: "Doctors",
    icon: Stethoscope,
    exact: false,
    requiredAny: ["doctors:read"],
  },
  {
    href: "/admin/branches",
    label: "Branches",
    icon: Building2,
    exact: false,
    requiredAny: ["branches:read"],
  },
  {
    href: "/admin/results",
    label: "Results",
    icon: Images,
    exact: false,
    requiredAny: ["results:read"],
  },
  {
    href: "/admin/testimonials",
    label: "Testimonials",
    icon: MessageSquareQuote,
    exact: false,
    requiredAny: ["testimonials:read"],
  },
  {
    href: "/admin/enquiries",
    label: "Enquiries",
    icon: Inbox,
    exact: false,
    requiredAny: ["enquiries:read"],
  },
  {
    href: "/admin/seo",
    label: "SEO",
    icon: Globe,
    exact: false,
    requiredAny: ["seo:manage", "redirects:manage"],
  },
  {
    href: "/admin/custom-code",
    label: "Custom Code",
    icon: Code2,
    exact: false,
    requiredAny: ["snippets:manage"],
  },
  {
    href: "/admin/media",
    label: "Media",
    icon: ImageIcon,
    exact: false,
    requiredAny: ["media:read"],
  },
  {
    href: "/admin/users",
    label: "Staff & Logs",
    icon: Users,
    exact: false,
    requiredAny: ["users:manage", "audit:read"],
  },
];

export function CmsShell({
  userName,
  roleName,
  children,
}: {
  userName: string;
  roleName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { hasAnyPermission } = useAdminAccess();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const visibleNavLinks = NAV_LINKS.filter((item) =>
    hasAnyPermission(item.requiredAny)
  );

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFFFF] text-[#16232B]">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#DDE3E7] px-5">
          <Link
            href="/admin"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-2.5 font-sans text-[17px] font-bold tracking-tight text-[#16232B]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0F4C5C] text-[13px] font-bold text-white"
            >
              MH
            </span>
            <span>Mister Hair</span>
            <span className="rounded-md bg-[#E36F47]/12 px-1.5 py-0.5 text-[11px] font-semibold text-[#E36F47]">
              CMS
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="CMS sidebar navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNavLinks.map((item) => {
            const matchesPath = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const isPending = pendingHref === item.href;
            const active = pendingHref ? isPending : matchesPath;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (item.href !== pathname) {
                    setPendingHref(item.href);
                  }
                  setDrawerOpen(false);
                }}
                className={`flex h-10 items-center justify-between gap-3 rounded-[8px] px-3 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[#0F4C5C] font-semibold text-white shadow-xs"
                    : "text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? "text-white" : "text-[#5B6B75]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {isPending && (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-white/90" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#DDE3E7] p-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-10 w-full items-center justify-between rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] px-3 text-[13px] font-semibold text-[#0F4C5C] transition-colors hover:border-[#0F4C5C]/40 hover:bg-[#0F4C5C]/5"
        >
          <span>Live Site</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-[8px] bg-[#F6F8F9] px-3 py-2.5">
          <p className="truncate text-[13px] font-semibold text-[#16232B]">
            {userName}
          </p>
          <p className="truncate text-[12px] text-[#5B6B75]">{roleName}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[8px] border border-[#DDE3E7] bg-white px-3 text-[13px] font-semibold text-[#16232B] transition-colors hover:border-[#C53030]/40 hover:bg-[#C53030]/5 hover:text-[#C53030] disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="cms-admin overflow-x-clip">
      {/* Desktop fixed 240px left sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-[240px] lg:border-r lg:border-[#DDE3E7] lg:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile / tablet header below 1024px */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#DDE3E7] bg-white px-4 lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] text-[#16232B]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link
            href="/admin"
            className="flex items-center gap-2 text-[15px] font-bold text-[#16232B]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0F4C5C] text-[11px] font-bold text-white">
              MH
            </span>
            <span>Mister Hair CMS</span>
          </Link>
        </div>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#DDE3E7] px-2.5 py-1.5 text-[12px] font-semibold text-[#0F4C5C]"
        >
          <span>Live Site</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </header>

      {/* Mobile / tablet drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#16232B]/45 backdrop-blur-[1px]"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[240px] border-r border-[#DDE3E7] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main full-width content frame (max 1440px, 32px padding on desktop) */}
      <div className="lg:pl-[240px]">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:p-[32px]">
          {children}
        </div>
      </div>
    </div>
  );
}
