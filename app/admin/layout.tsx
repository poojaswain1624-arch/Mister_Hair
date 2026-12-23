import type { Metadata } from "next";
import React from "react";
import { getCurrentAdmin } from "@/lib/rbac";
import { AdminAccessProvider } from "@/components/admin/AdminAccessContext";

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

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentAdmin();
  const isSuperAdmin = admin ? admin.roles.includes("Super Admin") : false;
  const permissions = admin ? Array.from(admin.permissions) : [];

  return (
    <AdminAccessProvider isSuperAdmin={isSuperAdmin} permissions={permissions}>
      <div className="cms-admin min-h-screen bg-[#F6F8F9] text-[#16232B]">
        {children}
      </div>
    </AdminAccessProvider>
  );
}
