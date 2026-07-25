import type { AccountStorageRow } from "@/features/storage/types";

/** Pure helper — safe for client and server. */
export function pickMostFreeAccount(
  accounts: AccountStorageRow[],
): AccountStorageRow | null {
  const healthy = accounts.filter(
    (a) => a.status === "healthy" && a.freeBytes !== null,
  );
  if (healthy.length === 0) {
    return accounts.find((a) => a.status === "healthy") ?? null;
  }

  return healthy.reduce((best, current) => {
    const bestFree = BigInt(best.freeBytes ?? "0");
    const currentFree = BigInt(current.freeBytes ?? "0");
    return currentFree > bestFree ? current : best;
  });
}
