import crypto from "node:crypto";
import {
  ALLOWED_MCP_SCOPE_SET,
  type AllowedMcpScope,
  MCP_STAFF_SCOPE_DEFINITIONS,
} from "@/lib/mcp-staff-scopes";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";

export { ALLOWED_MCP_SCOPE_SET, MCP_STAFF_SCOPE_DEFINITIONS };
export type { AllowedMcpScope };

export const MCP_TOKEN_PREFIX = "mhmcp_live_";

export interface StaffMcpBranchScope {
  id: string;
  name: string;
  city: string;
}

export interface StaffMcpActor {
  tokenId: string;
  tokenName: string;
  tokenPrefix: string;
  tokenExpiresAt: string;
  userId: string;
  userName: string;
  userEmail: string;
  roles: string[];
  rolePermissions: Set<string>;
  tokenScopes: Set<string>;
  effectivePermissions: Set<string>;
  branchScopes: StaffMcpBranchScope[];
  ipAddress: string | null;
}

export type StaffMcpAuthResult =
  | { ok: true; actor: StaffMcpActor }
  | {
      ok: false;
      status: 401 | 429;
      error: string;
      retryAfterSeconds?: number;
    };

export interface McpAccessTokenSummary {
  id: string;
  name: string;
  tokenPrefix: string;
  userId: string;
  userName: string;
  userEmail: string;
  userIsActive: boolean;
  allowedScopes: string[];
  isActive: boolean;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  lastUsedIp: string | null;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// RATE LIMITING (IN-MEMORY SLIDING WINDOW)
// -----------------------------------------------------------------------------

interface RateBucket {
  timestamps: number[];
}

const AUTH_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_FAILURE_MAX_PER_IP = 10;
const TOKEN_REQUEST_WINDOW_MS = 60 * 1000;
const TOKEN_REQUEST_MAX_PER_MIN = 120;

const authFailureBuckets = new Map<string, RateBucket>();
const tokenRequestBuckets = new Map<string, RateBucket>();

function pruneBucket(timestamps: number[], windowMs: number, now: number): number[] {
  const cutoff = now - windowMs;
  return timestamps.filter((t) => t > cutoff);
}

function pruneMapIfNeeded(map: Map<string, RateBucket>, windowMs: number, now: number) {
  if (map.size < 1000) return;
  for (const [key, bucket] of map.entries()) {
    const active = pruneBucket(bucket.timestamps, windowMs, now);
    if (active.length === 0) {
      map.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}

export function isIpAuthFailureRateLimited(
  ipKey: string,
  now = Date.now()
): { limited: boolean; retryAfterSeconds: number } {
  const bucket = authFailureBuckets.get(ipKey);
  if (!bucket) return { limited: false, retryAfterSeconds: 0 };
  bucket.timestamps = pruneBucket(bucket.timestamps, AUTH_FAILURE_WINDOW_MS, now);
  if (bucket.timestamps.length >= AUTH_FAILURE_MAX_PER_IP) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + AUTH_FAILURE_WINDOW_MS - now) / 1000)
    );
    return { limited: true, retryAfterSeconds };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

export function recordIpAuthFailure(ipKey: string, now = Date.now()): void {
  pruneMapIfNeeded(authFailureBuckets, AUTH_FAILURE_WINDOW_MS, now);
  const existing = authFailureBuckets.get(ipKey);
  const active = existing
    ? pruneBucket(existing.timestamps, AUTH_FAILURE_WINDOW_MS, now)
    : [];
  active.push(now);
  authFailureBuckets.set(ipKey, { timestamps: active });
}

export function checkTokenRateLimit(
  tokenId: string,
  now = Date.now()
): { limited: boolean; retryAfterSeconds: number } {
  pruneMapIfNeeded(tokenRequestBuckets, TOKEN_REQUEST_WINDOW_MS, now);
  const existing = tokenRequestBuckets.get(tokenId);
  const active = existing
    ? pruneBucket(existing.timestamps, TOKEN_REQUEST_WINDOW_MS, now)
    : [];
  if (active.length >= TOKEN_REQUEST_MAX_PER_MIN) {
    tokenRequestBuckets.set(tokenId, { timestamps: active });
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + TOKEN_REQUEST_WINDOW_MS - now) / 1000)
    );
    return { limited: true, retryAfterSeconds };
  }
  active.push(now);
  tokenRequestBuckets.set(tokenId, { timestamps: active });
  return { limited: false, retryAfterSeconds: 0 };
}

export function resetMcpRateLimitersForTest(): void {
  authFailureBuckets.clear();
  tokenRequestBuckets.clear();
}

// -----------------------------------------------------------------------------
// TOKEN CRYPTO & REQUEST HELPERS
// -----------------------------------------------------------------------------

export function extractClientIp(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return null;
}

export function hashMcpToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function generateMcpTokenString(): {
  rawToken: string;
  tokenPrefix: string;
  tokenHash: string;
} {
  const secretPart = crypto.randomBytes(32).toString("base64url");
  const rawToken = `${MCP_TOKEN_PREFIX}${secretPart}`;
  const tokenPrefix = rawToken.slice(0, 18);
  const tokenHash = hashMcpToken(rawToken);
  return { rawToken, tokenPrefix, tokenHash };
}

function constantTimeHexEqual(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const a = Buffer.from(aHex, "hex");
  const b = Buffer.from(bHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// -----------------------------------------------------------------------------
// PII MASKING & BRANCH SCOPE ISOLATION
// -----------------------------------------------------------------------------

export function maskEmail(email: string): string {
  const trimmed = (email || "").trim();
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 0) return "***";
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const dotIdx = domain.lastIndexOf(".");
  const visibleLocal = local.slice(0, 1);
  if (dotIdx > 0) {
    const domainHead = domain.slice(0, 1);
    const tld = domain.slice(dotIdx);
    return `${visibleLocal}***@${domainHead}***${tld}`;
  }
  return `${visibleLocal}***@***`;
}

export function maskPhone(phone: string): string {
  const clean = (phone || "").replace(/\s+/g, " ").trim();
  if (!clean) return "***";
  const digits = clean.replace(/[^\d]/g, "");
  if (digits.length <= 4) return "****";
  const tail = digits.slice(-4);
  if (clean.startsWith("+")) {
    const prefix = clean.slice(0, Math.min(3, clean.indexOf(" ") > 0 ? clean.indexOf(" ") : 3));
    return `${prefix} ••••••${tail}`;
  }
  return `••••••${tail}`;
}

export function hasStaffMcpPermission(
  actor: StaffMcpActor,
  permission: AllowedMcpScope | string
): boolean {
  return actor.effectivePermissions.has(permission);
}

export function isBranchAllowedForActor(
  actor: StaffMcpActor,
  preferredClinic: string
): boolean {
  if (actor.branchScopes.length === 0) return true;
  const target = (preferredClinic || "").toLowerCase().trim();
  if (!target) return false;
  return actor.branchScopes.some(
    (b) =>
      target.includes(b.name.toLowerCase()) ||
      (b.city && target.includes(b.city.toLowerCase()))
  );
}

// -----------------------------------------------------------------------------
// BEARER AUTHENTICATION (FAIL-CLOSED + AUDIT LOGGING)
// -----------------------------------------------------------------------------

function extractBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(\S+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (
    !token ||
    !token.startsWith(MCP_TOKEN_PREFIX) ||
    token.length < 36 ||
    token.length > 128 ||
    /[\s\r\n]/.test(token)
  ) {
    return null;
  }
  return token;
}

export async function authenticateStaffMcpRequest(
  req: Request
): Promise<StaffMcpAuthResult> {
  const ipAddress = extractClientIp(req);
  const ipKey = ipAddress || "unknown-ip";

  const failureLimit = isIpAuthFailureRateLimited(ipKey);
  if (failureLimit.limited) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: failureLimit.retryAfterSeconds,
      error: "Too many failed authentication attempts. Try again later.",
    };
  }

  const rawToken = extractBearerToken(req);
  if (!rawToken) {
    recordIpAuthFailure(ipKey);
    await writeAuditLog({
      action: "mcp.auth_failed",
      entityType: "mcp_staff",
      summary: "Rejected Staff MCP request: missing or malformed Bearer token",
      metadata: { reason: "missing_or_malformed_token" },
      ipAddress,
    });
    return {
      ok: false,
      status: 401,
      error: "Unauthorized: valid Staff MCP Bearer token is required.",
    };
  }

  const tokenHash = hashMcpToken(rawToken);
  const record = await prisma.mcpAccessToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      tokenHash: true,
      allowedScopes: true,
      isActive: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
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
          branchScopes: {
            select: {
              branch: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!record || !constantTimeHexEqual(record.tokenHash, tokenHash)) {
    recordIpAuthFailure(ipKey);
    await writeAuditLog({
      action: "mcp.auth_failed",
      entityType: "mcp_staff",
      summary: `Rejected unknown Staff MCP token (${rawToken.slice(0, 14)}...)`,
      metadata: {
        reason: "unknown_token",
        tokenPrefix: rawToken.slice(0, 14),
      },
      ipAddress,
    });
    return {
      ok: false,
      status: 401,
      error: "Unauthorized: invalid Staff MCP Bearer token.",
    };
  }

  const now = new Date();
  let failureReason: string | null = null;
  if (record.revokedAt || !record.isActive) {
    failureReason = "token_revoked";
  } else if (record.expiresAt <= now) {
    failureReason = "token_expired";
  } else if (!record.user || !record.user.isActive) {
    failureReason = "user_disabled";
  }

  if (failureReason) {
    recordIpAuthFailure(ipKey);
    await writeAuditLog({
      userId: record.user?.id ?? null,
      action: "mcp.auth_failed",
      entityType: "mcp_staff",
      entityId: record.id,
      summary: `Rejected Staff MCP token "${record.name}" (${failureReason})`,
      metadata: {
        reason: failureReason,
        tokenPrefix: record.tokenPrefix,
      },
      ipAddress,
    });
    return {
      ok: false,
      status: 401,
      error: "Unauthorized: Staff MCP token is inactive, expired, or revoked.",
    };
  }

  const tokenRate = checkTokenRateLimit(record.id);
  if (tokenRate.limited) {
    await writeAuditLog({
      userId: record.user.id,
      action: "mcp.rate_limited",
      entityType: "mcp_staff",
      entityId: record.id,
      summary: `Rate-limited Staff MCP token "${record.name}"`,
      metadata: { tokenPrefix: record.tokenPrefix },
      ipAddress,
    });
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: tokenRate.retryAfterSeconds,
      error: "Rate limit exceeded for this Staff MCP token.",
    };
  }

  const roles = record.user.roles.map((ur) => ur.role.name);
  const isSuperAdmin = roles.includes("Super Admin");
  const rolePermissions = new Set<string>();
  for (const ur of record.user.roles) {
    for (const rp of ur.role.permissions) {
      rolePermissions.add(`${rp.permission.resource}:${rp.permission.action}`);
    }
  }

  // Double-lock principle of least privilege:
  // A token can only exercise scopes present in ALLOWED_MCP_SCOPE_SET,
  // explicitly granted on the token, AND permitted by the user's live RBAC roles.
  const tokenScopes = new Set<string>(
    record.allowedScopes.filter((s) => ALLOWED_MCP_SCOPE_SET.has(s))
  );
  const effectivePermissions = new Set<string>();
  for (const scope of tokenScopes) {
    if (isSuperAdmin || rolePermissions.has(scope)) {
      effectivePermissions.add(scope);
    }
  }

  const branchScopes = record.user.branchScopes.map((bs) => ({
    id: bs.branch.id,
    name: bs.branch.name,
    city: bs.branch.city,
  }));

  // Update last-used telemetry asynchronously without leaking errors.
  prisma.mcpAccessToken
    .update({
      where: { id: record.id },
      data: { lastUsedAt: now, lastUsedIp: ipAddress },
    })
    .catch((err) => {
      console.error("[mcp-staff-auth] Failed to update lastUsedAt:", err);
    });

  return {
    ok: true,
    actor: {
      tokenId: record.id,
      tokenName: record.name,
      tokenPrefix: record.tokenPrefix,
      tokenExpiresAt: record.expiresAt.toISOString(),
      userId: record.user.id,
      userName: record.user.name,
      userEmail: record.user.email,
      roles,
      rolePermissions,
      tokenScopes,
      effectivePermissions,
      branchScopes,
      ipAddress,
    },
  };
}

// -----------------------------------------------------------------------------
// ADMIN CRUD FOR STAFF MCP TOKENS
// -----------------------------------------------------------------------------

export async function listMcpAccessTokens(): Promise<McpAccessTokenSummary[]> {
  const rows = await prisma.mcpAccessToken.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      userId: true,
      allowedScopes: true,
      isActive: true,
      expiresAt: true,
      revokedAt: true,
      lastUsedAt: true,
      lastUsedIp: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          email: true,
          isActive: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    tokenPrefix: row.tokenPrefix,
    userId: row.userId,
    userName: row.user.name,
    userEmail: row.user.email,
    userIsActive: row.user.isActive,
    allowedScopes: row.allowedScopes,
    isActive: row.isActive,
    expiresAt: row.expiresAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
    lastUsedIp: row.lastUsedIp,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function createMcpAccessToken(
  input: {
    name: string;
    userId: string;
    allowedScopes: string[];
    expiresInDays: number;
  },
  actorAdminId: string,
  ipAddress?: string | null
): Promise<{ token: McpAccessTokenSummary; rawToken: string }> {
  const cleanName = input.name.trim();
  if (cleanName.length < 3) {
    throw new Error("Token label must be at least 3 characters.");
  }

  const cleanScopes = Array.from(
    new Set(input.allowedScopes.filter((s) => ALLOWED_MCP_SCOPE_SET.has(s)))
  );
  if (cleanScopes.length === 0) {
    throw new Error("Select at least one allowed MCP scope.");
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, name: true, email: true, isActive: true },
  });
  if (!targetUser) {
    throw new Error("Selected staff user does not exist.");
  }
  if (!targetUser.isActive) {
    throw new Error("Cannot issue an MCP token for a disabled staff account.");
  }

  const days = Math.min(365, Math.max(1, Math.round(input.expiresInDays || 90)));
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const { rawToken, tokenPrefix, tokenHash } = generateMcpTokenString();

  const created = await prisma.mcpAccessToken.create({
    data: {
      name: cleanName,
      tokenPrefix,
      tokenHash,
      userId: targetUser.id,
      allowedScopes: cleanScopes,
      isActive: true,
      expiresAt,
      createdById: actorAdminId,
    },
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      userId: true,
      allowedScopes: true,
      isActive: true,
      expiresAt: true,
      revokedAt: true,
      lastUsedAt: true,
      lastUsedIp: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    userId: actorAdminId,
    action: "mcp_token.create",
    entityType: "mcp_token",
    entityId: created.id,
    summary: `Issued Staff MCP token "${created.name}" (${created.tokenPrefix}...) for ${targetUser.email}`,
    metadata: {
      targetUserId: targetUser.id,
      allowedScopes: cleanScopes,
      expiresAt: created.expiresAt.toISOString(),
    },
    ipAddress,
  });

  return {
    rawToken,
    token: {
      id: created.id,
      name: created.name,
      tokenPrefix: created.tokenPrefix,
      userId: created.userId,
      userName: targetUser.name,
      userEmail: targetUser.email,
      userIsActive: targetUser.isActive,
      allowedScopes: created.allowedScopes,
      isActive: created.isActive,
      expiresAt: created.expiresAt.toISOString(),
      revokedAt: null,
      lastUsedAt: null,
      lastUsedIp: null,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

export async function revokeMcpAccessToken(
  tokenId: string,
  actorAdminId: string,
  ipAddress?: string | null
): Promise<McpAccessTokenSummary> {
  const existing = await prisma.mcpAccessToken.findUnique({
    where: { id: tokenId },
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      user: { select: { name: true, email: true, isActive: true } },
    },
  });
  if (!existing) {
    throw new Error("NOT_FOUND");
  }

  const now = new Date();
  const updated = await prisma.mcpAccessToken.update({
    where: { id: tokenId },
    data: {
      isActive: false,
      revokedAt: now,
    },
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      userId: true,
      allowedScopes: true,
      isActive: true,
      expiresAt: true,
      revokedAt: true,
      lastUsedAt: true,
      lastUsedIp: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    userId: actorAdminId,
    action: "mcp_token.revoke",
    entityType: "mcp_token",
    entityId: updated.id,
    summary: `Revoked Staff MCP token "${updated.name}" (${updated.tokenPrefix}...) for ${existing.user.email}`,
    ipAddress,
  });

  return {
    id: updated.id,
    name: updated.name,
    tokenPrefix: updated.tokenPrefix,
    userId: updated.userId,
    userName: existing.user.name,
    userEmail: existing.user.email,
    userIsActive: existing.user.isActive,
    allowedScopes: updated.allowedScopes,
    isActive: updated.isActive,
    expiresAt: updated.expiresAt.toISOString(),
    revokedAt: updated.revokedAt ? updated.revokedAt.toISOString() : null,
    lastUsedAt: updated.lastUsedAt ? updated.lastUsedAt.toISOString() : null,
    lastUsedIp: updated.lastUsedIp,
    createdAt: updated.createdAt.toISOString(),
  };
}
