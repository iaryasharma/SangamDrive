export function formatBytes(value: string | null | undefined): string {
  if (value == null) return "—";
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return value;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

export function usagePercent(
  usageBytes: string,
  limitBytes: string | null,
): number {
  if (!limitBytes) return 0;
  const usage = Number(usageBytes);
  const limit = Number(limitBytes);
  if (!Number.isFinite(usage) || !Number.isFinite(limit) || limit <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((usage / limit) * 100));
}
