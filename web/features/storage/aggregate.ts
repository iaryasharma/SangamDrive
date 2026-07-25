import type { AccountStorageRow, StorageSummary } from "@/features/storage/types";

/** Pure aggregation — unit-tested without Google/Prisma. */
export function aggregateStorageRows(
  rows: AccountStorageRow[],
): Omit<StorageSummary, "fetchedAt" | "accounts"> & {
  accounts: AccountStorageRow[];
} {
  let totalUsage = BigInt(0);
  let totalLimit: bigint | null = BigInt(0);
  let hasAnyLimit = false;

  for (const row of rows) {
    totalUsage += BigInt(row.usageBytes);
    if (row.limitBytes !== null) {
      hasAnyLimit = true;
      totalLimit = (totalLimit ?? BigInt(0)) + BigInt(row.limitBytes);
    }
  }

  if (!hasAnyLimit) {
    totalLimit = null;
  }

  const totalFree = totalLimit !== null ? totalLimit - totalUsage : null;

  return {
    totalLimitBytes: totalLimit !== null ? totalLimit.toString() : null,
    totalUsageBytes: totalUsage.toString(),
    totalFreeBytes: totalFree !== null ? totalFree.toString() : null,
    accounts: rows,
  };
}
