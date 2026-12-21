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
    <div className="cms-admin min-h-screen bg-[#F6F8F9] text-[#16232B]">
      {children}
    </div>
  );
}
