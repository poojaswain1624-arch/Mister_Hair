import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: {
    default: "CMS Admin | Mister Hair",
    template: "%s | Mister Hair Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1B1612]">
      {children}
    </div>
  );
}
