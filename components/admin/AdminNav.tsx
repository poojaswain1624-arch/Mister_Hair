"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  FileText,
  Globe,
  Images,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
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
    { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote, exact: false },
    { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, exact: false },
    { href: "/admin/seo", label: "SEO", icon: Globe, exact: false },
    { href: "/admin/media", label: "Media", icon: ImageIcon, exact: false },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#1B1612]/10 bg-[#FBF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="font-display text-xl font-medium text-[#1B1612]">
            Mister <span className="text-[#A44E24]">Hair</span>{" "}
            <span className="ml-1 rounded-full border border-[#1B1612]/15 bg-[#F3EBDF] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B1612]/75">
              CMS
            </span>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {links.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-[#1B1612] text-[#FBF8F3]"
                      : "text-[#1B1612]/75 hover:bg-[#F3EBDF] hover:text-[#1B1612]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="hidden items-center gap-1.5 rounded-full border border-[#1B1612]/15 px-3 py-1.5 text-xs font-medium text-[#1B1612]/80 hover:border-[#A44E24] hover:text-[#A44E24] sm:inline-flex"
          >
            <span>Live Site</span>
            <ExternalLink className="h-3 w-3" />
          </Link>

          <div className="hidden text-right md:block">
            <p className="text-xs font-semibold text-[#1B1612]">{userName}</p>
            <p className="text-[11px] text-[#A44E24]">{roleName}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/15 bg-[#F3EBDF]/70 px-3 py-1.5 text-xs font-semibold text-[#1B1612] hover:bg-[#1B1612] hover:text-[#FBF8F3] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
