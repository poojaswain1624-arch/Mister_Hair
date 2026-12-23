"use client";

import React, { createContext, useContext, useMemo } from "react";

interface AdminAccessValue {
  isSuperAdmin: boolean;
  hasAnyPermission: (requiredAny?: string[]) => boolean;
}

const AdminAccessContext = createContext<AdminAccessValue>({
  isSuperAdmin: false,
  hasAnyPermission: () => true,
});

export function AdminAccessProvider({
  isSuperAdmin,
  permissions,
  children,
}: {
  isSuperAdmin: boolean;
  permissions: string[];
  children: React.ReactNode;
}) {
  const value = useMemo<AdminAccessValue>(() => {
    const permSet = new Set(permissions);
    return {
      isSuperAdmin,
      hasAnyPermission: (requiredAny?: string[]) => {
        if (!requiredAny || requiredAny.length === 0) return true;
        if (isSuperAdmin) return true;
        return requiredAny.some((perm) => permSet.has(perm));
      },
    };
  }, [isSuperAdmin, permissions]);

  return (
    <AdminAccessContext.Provider value={value}>
      {children}
    </AdminAccessContext.Provider>
  );
}

export function useAdminAccess(): AdminAccessValue {
  return useContext(AdminAccessContext);
}
