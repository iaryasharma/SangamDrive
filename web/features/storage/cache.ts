import type { StorageSummary } from "@/features/storage/types";

type CacheEntry = {
  expiresAt: number;
  summary: StorageSummary;
};

const summaryCache = new Map<string, CacheEntry>();

export function getCachedStorageSummary(
  userId: string,
): CacheEntry | undefined {
  return summaryCache.get(userId);
}

export function setCachedStorageSummary(
  userId: string,
  entry: CacheEntry,
): void {
  summaryCache.set(userId, entry);
}

export function invalidateStorageSummaryCache(userId: string): void {
  summaryCache.delete(userId);
}
