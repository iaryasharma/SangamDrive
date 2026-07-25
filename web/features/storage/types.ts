export type AccountStorageRow = {
  id: string;
  googleEmail: string;
  status: "healthy" | "reconnect_required";
  limitBytes: string | null;
  usageBytes: string;
  freeBytes: string | null;
};

export type StorageSummary = {
  totalLimitBytes: string | null;
  totalUsageBytes: string;
  totalFreeBytes: string | null;
  fetchedAt: string;
  accounts: AccountStorageRow[];
};
