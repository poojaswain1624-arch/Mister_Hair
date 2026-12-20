"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  FileText,
  Images,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Stethoscope,
  Syringe,
} from "lucide-react";

export function AdminNav({
  userName,
  roleName,
}: {
  userName: string;
  roleName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const links = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/blogs", label: "Blogs", icon: FileText, exact: false },
    { href: "/admin/treatments", label: "Treatments", icon: Syringe, exact: false },
    { href: "/admin/doctors", label: "Doctors", icon: Stethoscope, exact: false },
    { href: "/admin/branches", label: "Branches", icon: Building2, exact: false },
    { href: "/admin/results", label: "Results", icon: Images, exact: false },
    { href: "/admin/media", label: "Media", icon: ImageIcon, exact: false },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#1B1612]/10 bg-[#FBF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/admin"
          className="inline-flex shrink-0 items-center whitespace-nowrap font-display text-lg font-medium text-[#1B1612] sm:text-xl"
        >
          <span>Mister</span>
          <span className="ml-1 text-[#A44E24]">Hair</span>
          <span className="ml-2 rounded-full border border-[#1B1612]/15 bg-[#F3EBDF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B1612]/75">
            CMS
          </span>
        </Link>

        <nav
          aria-label="Admin navigation"
          className="hidden items-center gap-1 lg:flex lg:flex-nowrap"
        >
          {links.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#1B1612] text-[#FBF8F3]"
                    : "text-[#1B1612]/75 hover:bg-[#F3EBDF] hover:text-[#1B1612]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1B1612]/15 px-3 py-1.5 text-xs font-medium text-[#1B1612]/80 hover:border-[#A44E24] hover:text-[#A44E24] sm:inline-flex"
          >
            <span>Live Site</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </Link>

          <div className="hidden text-right leading-tight xl:block">
            <p className="whitespace-nowrap text-xs font-semibold text-[#1B1612]">
              {userName}
            </p>
            <p className="whitespace-nowrap text-[10px] font-medium text-[#A44E24]">
              {roleName}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1B1612]/15 bg-[#F3EBDF]/70 px-3 py-1.5 text-xs font-semibold text-[#1B1612] hover:bg-[#1B1612] hover:text-[#FBF8F3] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </div>

      {/* Tablet / mobile navigation row */}
      <nav
        aria-label="Mobile admin navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#1B1612]/8 px-4 py-2 sm:px-6 lg:hidden"
      >
        {links.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#1B1612] text-[#FBF8F3]"
                  : "text-[#1B1612]/75 hover:bg-[#F3EBDF] hover:text-[#1B1612]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
