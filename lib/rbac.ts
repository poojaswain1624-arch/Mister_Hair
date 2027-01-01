import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: Set<string>;
}

/**
 * Resolves the currently signed-in admin user from the HTTP-only cookie and DB.
 * Cached per-request via React cache() and selects only auth/RBAC fields.
 * Returns null if unauthenticated, inactive, or session was revoked.
 */
export const getCurrentAdmin = cache(
  async (): Promise<AuthenticatedAdmin | null> => {
    const store = await cookies();
    const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const payload = verifySessionToken(rawToken);
    if (!payload) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        sessionVersion: true,
        roles: {
          select: {
            role: {
              select: {
                name: true,
                permissions: {
                  select: {
                    permission: {
                      select: {
                        resource: true,
                        action: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user || !user.isActive || user.sessionVersion !== payload.sessionVersion) {
      return null;
    }

    const roles = user.roles.map((ur) => ur.role.name);
    const permissions = new Set<string>();
    for (const ur of user.roles) {
      for (const rp of ur.role.permissions) {
        permissions.add(`${rp.permission.resource}:${rp.permission.action}`);
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles,
      permissions,
    };
  }
);

/**
 * Checks whether an authenticated admin holds a specific resource:action permission.
 */
export function hasPermission(
  admin: AuthenticatedAdmin,
  permission: string
): boolean {
  return admin.roles.includes("Super Admin") || admin.permissions.has(permission);
}

/**
 * Enforces authentication for Server Components under /admin (redirects to /admin/login).
 */
export async function requireAdminPage(
  requiredPermission?: string
): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (requiredPermission && !hasPermission(admin, requiredPermission)) {
    redirect("/admin?forbidden=1");
  }
  return admin;
}

/**
 * Enforces authentication & permission checks inside API routes/server actions.
 */
export async function requireAdminApi(
  requiredPermission?: string
): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("UNAUTHORIZED");
  }
  if (requiredPermission && !hasPermission(admin, requiredPermission)) {
    throw new Error("FORBIDDEN");
  }
  return admin;
}

/**
 * Records an immutable audit trail event without ever logging secrets or passwords.
 */
export async function writeAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary ?? null,
        metadata: (params.metadata as object) ?? undefined,
        ipAddress: params.ipAddress ? params.ipAddress.slice(0, 64) : null,
      },
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record entry:", err);
  }
}
