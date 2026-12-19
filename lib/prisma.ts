import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Normalizes a PostgreSQL connection URL in case surrounding quotes or extra whitespace
 * were entered in a hosting dashboard environment variable UI.
 */
function normalizeDatabaseUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  let val = raw.trim();
  if (val.startsWith("DATABASE_URL=")) val = val.slice("DATABASE_URL=".length).trim();
  if (val.startsWith("DIRECT_URL=")) val = val.slice("DIRECT_URL=".length).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  val = val.replace(/\s+@/, "@");
  return val || undefined;
}

const normalizedUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);

/**
 * Shared Prisma client instance (cached in development to avoid connection exhaustion).
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(normalizedUrl ? { datasources: { db: { url: normalizedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
