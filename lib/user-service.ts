import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/rbac";

export interface AdminRoleItem {
  id: string;
  name: string;
  description: string | null;
  permissions: {
    key: string;
    description: string | null;
  }[];
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  sessionVersion: number;
  lastLoginAt: string | null;
  createdAt: string;
  roles: { id: string; name: string }[];
  auditCount: number;
}

export interface AdminAuditLogRecord {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string | null;
  createdAt: string;
  actorName: string;
  actorEmail: string | null;
}

export async function listRolesWithPermissions(): Promise<AdminRoleItem[]> {
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      permissions: {
        select: {
          permission: {
            select: {
              resource: true,
              action: true,
              description: true,
            },
          },
        },
      },
    },
  });

  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    permissions: r.permissions
      .map((rp) => ({
        key: `${rp.permission.resource}:${rp.permission.action}`,
        description: rp.permission.description,
      }))
      .sort((a, b) => a.key.localeCompare(b.key)),
  }));
}

export async function listAdminUsers(): Promise<AdminUserRecord[]> {
  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      sessionVersion: true,
      lastLoginAt: true,
      createdAt: true,
      roles: {
        select: {
          role: {
            select: { id: true, name: true },
          },
        },
      },
      _count: {
        select: { auditLogs: true },
      },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    isActive: u.isActive,
    sessionVersion: u.sessionVersion,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
    roles: u.roles.map((ur) => ({ id: ur.role.id, name: ur.role.name })),
    auditCount: u._count.auditLogs,
  }));
}

export interface SaveAdminUserInput {
  id?: string;
  name: string;
  email: string;
  isActive: boolean;
  roleIds: string[];
  password?: string;
}

export async function saveAdminUser(
  input: SaveAdminUserInput,
  actorAdminId: string
): Promise<AdminUserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const cleanName = input.name.trim();
  const uniqueRoleIds = Array.from(new Set(input.roleIds.filter(Boolean)));

  if (uniqueRoleIds.length === 0) {
    throw new Error("Assign at least one role to the staff account.");
  }

  const validRoles = await prisma.role.findMany({
    where: { id: { in: uniqueRoleIds } },
    select: { id: true, name: true },
  });
  if (validRoles.length !== uniqueRoleIds.length) {
    throw new Error("One or more selected roles are invalid.");
  }

  const existing = input.id
    ? await prisma.user.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          sessionVersion: true,
          roles: {
            select: {
              roleId: true,
              role: { select: { name: true } },
            },
          },
        },
      })
    : null;

  if (input.id && !existing) {
    throw new Error("NOT_FOUND");
  }

  const duplicate = await prisma.user.findFirst({
    where: {
      email: normalizedEmail,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("Another staff account already uses this email address.");
  }

  if (!existing && (!input.password || input.password.trim().length < 8)) {
    throw new Error(
      "Password is required and must be at least 8 characters for a new staff account."
    );
  }

  if (input.password && input.password.trim().length > 0 && input.password.trim().length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  if (existing) {
    if (existing.id === actorAdminId && !input.isActive) {
      throw new Error("You cannot deactivate your own currently signed-in account.");
    }

    const hadSuperAdmin = existing.roles.some((r) => r.role.name === "Super Admin");
    const willHaveSuperAdmin = validRoles.some((r) => r.name === "Super Admin");

    if (hadSuperAdmin && (!willHaveSuperAdmin || !input.isActive)) {
      const otherActiveSuperAdmins = await prisma.user.count({
        where: {
          id: { not: existing.id },
          isActive: true,
          roles: { some: { role: { name: "Super Admin" } } },
        },
      });
      if (otherActiveSuperAdmins === 0) {
        throw new Error(
          "At least one active Super Admin account must remain in the system."
        );
      }
    }
  }

  const newPasswordTrimmed = input.password?.trim() || "";
  const passwordChanged = Boolean(newPasswordTrimmed);

  const savedId = await prisma.$transaction(async (tx) => {
    if (!existing) {
      const created = await tx.user.create({
        data: {
          name: cleanName,
          email: normalizedEmail,
          passwordHash: hashPassword(newPasswordTrimmed),
          isActive: Boolean(input.isActive),
          roles: {
            create: uniqueRoleIds.map((roleId) => ({ roleId })),
          },
        },
        select: { id: true },
      });
      return created.id;
    }

    const oldRoleIds = existing.roles.map((r) => r.roleId).sort().join(",");
    const nextRoleIdsSorted = [...uniqueRoleIds].sort().join(",");
    const rolesChanged = oldRoleIds !== nextRoleIdsSorted;
    const deactivated = existing.isActive && !input.isActive;
    const shouldBumpSession =
      existing.id !== actorAdminId &&
      (passwordChanged || rolesChanged || deactivated);

    await tx.user.update({
      where: { id: existing.id },
      data: {
        name: cleanName,
        email: normalizedEmail,
        isActive: Boolean(input.isActive),
        ...(passwordChanged ? { passwordHash: hashPassword(newPasswordTrimmed) } : {}),
        ...(shouldBumpSession ? { sessionVersion: { increment: 1 } } : {}),
      },
    });

    if (rolesChanged) {
      await tx.userRole.deleteMany({ where: { userId: existing.id } });
      await tx.userRole.createMany({
        data: uniqueRoleIds.map((roleId) => ({
          userId: existing.id,
          roleId,
        })),
      });
    }

    return existing.id;
  });

  const roleNames = validRoles.map((r) => r.name).join(", ");
  await writeAuditLog({
    userId: actorAdminId,
    action: existing ? "user.update" : "user.create",
    entityType: "user",
    entityId: savedId,
    summary: `${existing ? "Updated" : "Created"} staff account "${cleanName}" (${normalizedEmail}) · Roles: ${roleNames} · ${
      input.isActive ? "Active" : "Inactive"
    }${passwordChanged && existing ? " (password reset)" : ""}`,
  });

  const fresh = await prisma.user.findUniqueOrThrow({
    where: { id: savedId },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      sessionVersion: true,
      lastLoginAt: true,
      createdAt: true,
      roles: {
        select: { role: { select: { id: true, name: true } } },
      },
      _count: { select: { auditLogs: true } },
    },
  });

  return {
    id: fresh.id,
    name: fresh.name,
    email: fresh.email,
    isActive: fresh.isActive,
    sessionVersion: fresh.sessionVersion,
    lastLoginAt: fresh.lastLoginAt ? fresh.lastLoginAt.toISOString() : null,
    createdAt: fresh.createdAt.toISOString(),
    roles: fresh.roles.map((ur) => ({ id: ur.role.id, name: ur.role.name })),
    auditCount: fresh._count.auditLogs,
  };
}

export async function revokeUserSessions(
  targetUserId: string,
  actorAdminId: string
): Promise<AdminUserRecord> {
  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, name: true, email: true },
  });
  if (!existing) throw new Error("NOT_FOUND");

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { sessionVersion: { increment: 1 } },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      sessionVersion: true,
      lastLoginAt: true,
      createdAt: true,
      roles: {
        select: { role: { select: { id: true, name: true } } },
      },
      _count: { select: { auditLogs: true } },
    },
  });

  await writeAuditLog({
    userId: actorAdminId,
    action: "user.revoke_sessions",
    entityType: "user",
    entityId: updated.id,
    summary: `Revoked active sessions for "${updated.name}" (${updated.email})`,
  });

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    isActive: updated.isActive,
    sessionVersion: updated.sessionVersion,
    lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
    createdAt: updated.createdAt.toISOString(),
    roles: updated.roles.map((ur) => ({ id: ur.role.id, name: ur.role.name })),
    auditCount: updated._count.auditLogs,
  };
}

export async function listAdminAuditLogs(params?: {
  q?: string;
  entityType?: string;
  limit?: number;
}): Promise<AdminAuditLogRecord[]> {
  const q = params?.q?.trim();
  const entityType = params?.entityType?.trim();
  const take = Math.min(300, Math.max(20, params?.limit ?? 150));

  const rows = await prisma.auditLog.findMany({
    where: {
      ...(entityType && entityType !== "ALL" ? { entityType } : {}),
      ...(q
        ? {
            OR: [
              { action: { contains: q, mode: "insensitive" } },
              { entityType: { contains: q, mode: "insensitive" } },
              { summary: { contains: q, mode: "insensitive" } },
              { user: { name: { contains: q, mode: "insensitive" } } },
              { user: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    take,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      summary: true,
      createdAt: true,
      user: {
        select: { name: true, email: true },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    createdAt: row.createdAt.toISOString(),
    actorName: row.user?.name ?? "System",
    actorEmail: row.user?.email ?? null,
  }));
}
