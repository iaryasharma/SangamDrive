import type { StorageSummary } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

type StorageSummaryCardProps = {
  summary: StorageSummary;
};

function formatFetchedAt(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "just now";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 15) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleString();
}

export function StorageSummaryCard({ summary }: StorageSummaryCardProps) {
  const percent = usagePercent(
    summary.totalUsageBytes,
    summary.totalLimitBytes,
  );

  return (
    <section className="rounded-xl border border-border bg-surface-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
          Combined storage
        </p>
        <p className="text-[12px] text-text-muted" title={summary.fetchedAt}>
          Updated {formatFetchedAt(summary.fetchedAt)}
        </p>
      </div>
      <h2 className="mt-2 text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-text-primary sm:text-[32px]">
        {formatBytes(summary.totalUsageBytes)}
        <span className="text-text-muted">
          {" "}
          / {formatBytes(summary.totalLimitBytes)}
        </span>
      </h2>
      <p className="mt-2 text-[15px] leading-[1.55] text-text-secondary">
        {formatBytes(summary.totalFreeBytes)} free across{" "}
        {summary.accounts.length} connected Drive
        {summary.accounts.length === 1 ? "" : "s"}
      </p>
      <div
        className="mt-5 h-2 overflow-hidden rounded-full bg-surface-strong"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Combined storage used"
      >
        <div
          className="h-full rounded-full bg-brand-ochre transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </section>
  );
}
