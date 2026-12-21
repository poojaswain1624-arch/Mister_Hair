import { unstable_cache } from "next/cache";
import {
  SnippetDevice,
  SnippetDisplayScope,
  SnippetLocation,
  SnippetType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";
import { parsePathLines, type PublicCodeSnippet } from "@/lib/snippet-matcher";

export const PUBLIC_SNIPPETS_CACHE_TAG = "public-code-snippets";

export interface AdminCodeSnippetRecord {
  id: string;
  name: string;
  snippetType: SnippetType;
  location: SnippetLocation;
  displayScope: SnippetDisplayScope;
  includePaths: string[];
  excludePaths: string[];
  deviceType: SnippetDevice;
  code: string;
  notes: string | null;
  priority: number;
  isActive: boolean;
  updatedByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveSnippetInput {
  id?: string;
  name: string;
  snippetType: SnippetType;
  location: SnippetLocation;
  displayScope: SnippetDisplayScope;
  includePaths: string[];
  excludePaths: string[];
  deviceType: SnippetDevice;
  code: string;
  notes?: string | null;
  priority: number;
  isActive: boolean;
}

export async function listAdminSnippets(): Promise<AdminCodeSnippetRecord[]> {
  const rows = await prisma.codeSnippet.findMany({
    orderBy: [
      { isActive: "desc" },
      { location: "asc" },
      { priority: "asc" },
      { updatedAt: "desc" },
    ],
  });

  const userIds = Array.from(
    new Set(
      rows
        .map((r) => r.updatedById || r.createdById)
        .filter((id): id is string => Boolean(id))
    )
  );

  const userMap = new Map<string, string>();
  if (userIds.length > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true },
    });
    for (const u of users) {
      userMap.set(u.id, u.name);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    snippetType: row.snippetType,
    location: row.location,
    displayScope: row.displayScope,
    includePaths: row.includePaths,
    excludePaths: row.excludePaths,
    deviceType: row.deviceType,
    code: row.code,
    notes: row.notes,
    priority: row.priority,
    isActive: row.isActive,
    updatedByName:
      (row.updatedById && userMap.get(row.updatedById)) ||
      (row.createdById && userMap.get(row.createdById)) ||
      null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function saveAdminSnippet(
  input: SaveSnippetInput,
  adminId: string
): Promise<AdminCodeSnippetRecord> {
  const existing = input.id
    ? await prisma.codeSnippet.findUnique({ where: { id: input.id } })
    : null;

  const cleanInclude = parsePathLines(input.includePaths.join("\n"));
  const cleanExclude = parsePathLines(input.excludePaths.join("\n"));

  const data = {
    name: input.name.trim(),
    snippetType: input.snippetType,
    location: input.location,
    displayScope: input.displayScope,
    includePaths:
      input.displayScope === SnippetDisplayScope.SPECIFIC_PATHS
        ? cleanInclude
        : [],
    excludePaths: cleanExclude,
    deviceType: input.deviceType,
    code: input.code.trim(),
    notes: input.notes?.trim() || null,
    priority: Number.isFinite(input.priority) ? Math.round(input.priority) : 10,
    isActive: Boolean(input.isActive),
    updatedById: adminId,
  };

  const saved = existing
    ? await prisma.codeSnippet.update({
        where: { id: existing.id },
        data,
      })
    : await prisma.codeSnippet.create({
        data: {
          ...data,
          createdById: adminId,
        },
      });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "snippet.update" : "snippet.create",
    entityType: "code_snippet",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} custom code "${saved.name}" (${saved.location}, ${saved.isActive ? "Active" : "Paused"})`,
  });

  const editor = await prisma.user.findUnique({
    where: { id: adminId },
    select: { name: true },
  });

  return {
    id: saved.id,
    name: saved.name,
    snippetType: saved.snippetType,
    location: saved.location,
    displayScope: saved.displayScope,
    includePaths: saved.includePaths,
    excludePaths: saved.excludePaths,
    deviceType: saved.deviceType,
    code: saved.code,
    notes: saved.notes,
    priority: saved.priority,
    isActive: saved.isActive,
    updatedByName: editor?.name ?? null,
    createdAt: saved.createdAt.toISOString(),
    updatedAt: saved.updatedAt.toISOString(),
  };
}

export async function toggleAdminSnippet(
  id: string,
  isActive: boolean,
  adminId: string
): Promise<AdminCodeSnippetRecord> {
  const existing = await prisma.codeSnippet.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");

  const saved = await prisma.codeSnippet.update({
    where: { id },
    data: {
      isActive: Boolean(isActive),
      updatedById: adminId,
    },
  });

  await writeAuditLog({
    userId: adminId,
    action: saved.isActive ? "snippet.activate" : "snippet.pause",
    entityType: "code_snippet",
    entityId: saved.id,
    summary: `${saved.isActive ? "Activated" : "Paused"} custom code "${saved.name}"`,
  });

  const editor = await prisma.user.findUnique({
    where: { id: adminId },
    select: { name: true },
  });

  return {
    id: saved.id,
    name: saved.name,
    snippetType: saved.snippetType,
    location: saved.location,
    displayScope: saved.displayScope,
    includePaths: saved.includePaths,
    excludePaths: saved.excludePaths,
    deviceType: saved.deviceType,
    code: saved.code,
    notes: saved.notes,
    priority: saved.priority,
    isActive: saved.isActive,
    updatedByName: editor?.name ?? null,
    createdAt: saved.createdAt.toISOString(),
    updatedAt: saved.updatedAt.toISOString(),
  };
}

export async function deleteAdminSnippet(id: string, adminId: string) {
  const existing = await prisma.codeSnippet.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");

  await prisma.codeSnippet.delete({ where: { id } });

  await writeAuditLog({
    userId: adminId,
    action: "snippet.delete",
    entityType: "code_snippet",
    entityId: id,
    summary: `Deleted custom code "${existing.name}"`,
  });
}

const fetchCachedActiveSnippets = unstable_cache(
  async (): Promise<PublicCodeSnippet[]> => {
    try {
      const rows = await prisma.codeSnippet.findMany({
        where: { isActive: true },
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          snippetType: true,
          location: true,
          displayScope: true,
          includePaths: true,
          excludePaths: true,
          deviceType: true,
          code: true,
          priority: true,
        },
      });
      return rows;
    } catch (err) {
      console.error("[snippet-service] Falling back to empty snippets:", err);
      return [];
    }
  },
  ["active-public-code-snippets"],
  {
    revalidate: 60,
    tags: [PUBLIC_SNIPPETS_CACHE_TAG],
  }
);

export async function getActivePublicSnippets(): Promise<PublicCodeSnippet[]> {
  return fetchCachedActiveSnippets();
}
