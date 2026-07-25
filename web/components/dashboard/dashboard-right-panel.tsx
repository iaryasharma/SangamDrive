import Link from "next/link";
import {
  FolderPlus,
  HardDrive,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { StorageSummary } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

type DashboardRightPanelProps = {
  summary: StorageSummary | null;
};

export function DashboardRightPanel({ summary }: DashboardRightPanelProps) {
  const percent = summary
    ? usagePercent(summary.totalUsageBytes, summary.totalLimitBytes)
    : 0;

  return (
    <aside className="flex w-full flex-col gap-4 lg:w-[280px] lg:shrink-0">
      <div className="rounded-2xl border border-border bg-surface-card p-5">
        <p className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary">
          Storage Overview
        </p>

        {summary ? (
          <>
            <StorageDonut
              percent={percent}
              limitLabel={formatBytes(summary.totalLimitBytes)}
            />

            <ul className="mt-5 space-y-2.5 text-[13px]">
              <li className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-text-secondary">
                  <span className="size-2.5 rounded-full bg-brand-mint" />
                  Used
                </span>
                <span className="font-semibold text-text-primary">
                  {formatBytes(summary.totalUsageBytes)}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-text-secondary">
                  <span className="size-2.5 rounded-full border border-border bg-surface-strong" />
                  Free
                </span>
                <span className="font-semibold text-text-primary">
                  {formatBytes(summary.totalFreeBytes)}
                </span>
              </li>
            </ul>
          </>
        ) : (
          <p className="mt-4 text-[13px] text-text-secondary">
            Connect a Drive to see combined storage.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-success-500/20 bg-success-500/10 px-4 py-3.5">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-success-500"
            aria-hidden
          />
          <div>
            <p className="text-[13px] font-semibold text-text-primary">
              Your data stays in Google
            </p>
            <p className="mt-0.5 text-[12px] leading-[1.45] text-text-secondary">
              File bytes never rest on SangamDrive. Tokens are encrypted at
              rest.
            </p>
          </div>
        </div>
      </div>

      <div>
        <p className="mb-2.5 text-[12px] font-semibold tracking-[1.2px] text-text-muted uppercase">
          Quick actions
        </p>
        <ul className="flex flex-col gap-2">
          <QuickAction href="/files" icon={UploadCloud} label="Upload files" />
          <QuickAction href="/files" icon={FolderPlus} label="Browse folders" />
          <QuickAction
            href="/accounts"
            icon={HardDrive}
            label="Manage Drives"
          />
          <QuickAction href="/settings" icon={Trash2} label="Settings" />
        </ul>
      </div>
    </aside>
  );
}

function StorageDonut({
  percent,
  limitLabel,
}: {
  percent: number;
  limitLabel: string;
}) {
  const size = 168;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative mx-auto mt-5 size-[168px]"
      role="img"
      aria-label={`${clamped}% of ${limitLabel} used`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Free track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--sd-surface-strong)"
          strokeWidth={stroke}
        />
        {/* Used arc — mint, matches legend */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--sd-brand-mint)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-[28px] leading-none font-semibold tracking-[-0.03em] text-text-primary">
          {clamped}%
        </p>
        <p className="mt-1.5 text-[12px] text-text-muted">of {limitLabel}</p>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof UploadCloud;
  label: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-card px-3.5 py-3 text-[13px] font-medium text-text-primary transition-colors hover:border-text-muted hover:bg-background"
      >
        <Icon className="size-4 text-text-muted" aria-hidden />
        {label}
      </Link>
    </li>
  );
}
