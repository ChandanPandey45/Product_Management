import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Neon suspends an idle database and takes a few seconds to wake it, which is longer than
// Prisma's default 5s connect timeout. Values already set in DATABASE_URL are kept.
function databaseUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has('connect_timeout')) url.searchParams.set('connect_timeout', '15');
    if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '20');
    return url.toString();
  } catch {
    return raw;
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(),
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

const TRANSIENT_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Retry a database operation when Neon dropped the connection (idle suspend,
 * "terminating connection due to administrator command"). Only use for
 * operations that are safe to repeat (our replace-sync is atomic + idempotent).
 */
export async function withDbRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (e: any) {
      lastError = e;
      const transient = TRANSIENT_CODES.has(e?.code) || /terminating connection|Closed|E57P01|Can't reach database/i.test(String(e?.message || e));
      if (!transient || i === attempts) break;
      // Reset only a dropped connection. When the server is merely unreachable, disconnecting
      // would also break other queries still waiting on the same client.
      if (/terminating connection|Closed|E57P01/i.test(String(e?.message || e))) {
        try { await prisma.$disconnect(); } catch { /* reconnects on next query */ }
      }
      await new Promise(r => setTimeout(r, 1500 * i));
    }
  }
  throw lastError;
}
