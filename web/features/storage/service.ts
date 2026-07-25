import { STORAGE_SUMMARY_CACHE_MS } from "@/lib/constants";
import {
  getDriveStorageQuota,
  isRevokedOrUnauthorized,
} from "@/lib/google/drive";
import { prisma } from "@/lib/prisma";
import { getUsableAccessToken } from "@/features/accounts/service";
import { aggregateStorageRows } from "@/features/storage/aggregate";
import {
  getCachedStorageSummary,
  invalidateStorageSummaryCache,
  setCachedStorageSummary,
} from "@/features/storage/cache";
import { pickMostFreeAccount } from "@/features/storage/pick";
import type {
  AccountStorageRow,
  StorageSummary,
} from "@/features/storage/types";

export type { AccountStorageRow, StorageSummary };
export { pickMostFreeAccount, invalidateStorageSummaryCache };

function bigintToString(value: bigint): string {
  return value.toString();
}

export async function getStorageSummary(
  userId: string,
  options?: { refresh?: boolean },
): Promise<StorageSummary> {
  const cached = getCachedStorageSummary(userId);
  if (!options?.refresh && cached && cached.expiresAt > Date.now()) {
    return cached.summary;
  }

  const accounts = await prisma.connectedAccount.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      googleEmail: true,
      status: true,
    },
  });

  const rows: AccountStorageRow[] = await Promise.all(
    accounts.map(async (account) => {
      if (account.status === "reconnect_required") {
        return {
          id: account.id,
          googleEmail: account.googleEmail,
          status: "reconnect_required" as const,
          limitBytes: null,
          usageBytes: "0",
          freeBytes: null,
        };
      }

      try {
        const accessToken = await getUsableAccessToken(userId, account.id);
        const quota = await getDriveStorageQuota(accessToken);
        const freeBytes =
          quota.limitBytes !== null
            ? quota.limitBytes - quota.usageBytes
            : null;

        return {
          id: account.id,
          googleEmail: account.googleEmail,
          status: "healthy" as const,
          limitBytes:
            quota.limitBytes !== null ? bigintToString(quota.limitBytes) : null,
          usageBytes: bigintToString(quota.usageBytes),
          freeBytes: freeBytes !== null ? bigintToString(freeBytes) : null,
        };
      } catch (error) {
        if (isRevokedOrUnauthorized(error)) {
          await prisma.connectedAccount.update({
            where: { id: account.id },
            data: { status: "reconnect_required" },
          });
        }
        return {
          id: account.id,
          googleEmail: account.googleEmail,
          status: "reconnect_required" as const,
          limitBytes: null,
          usageBytes: "0",
          freeBytes: null,
        };
      }
    }),
  );

  const aggregated = aggregateStorageRows(rows);
  const summary: StorageSummary = {
    ...aggregated,
    fetchedAt: new Date().toISOString(),
  };

  setCachedStorageSummary(userId, {
    expiresAt: Date.now() + STORAGE_SUMMARY_CACHE_MS,
    summary,
  });

  return summary;
}
