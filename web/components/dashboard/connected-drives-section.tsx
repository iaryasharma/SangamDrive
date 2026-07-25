import Link from "next/link";
import { GoogleDriveIcon } from "@/components/icons/brand";
import type { AccountStorageRow } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

const BARS = [
  "bg-brand-mint",
  "bg-brand-ochre",
  "bg-brand-pink",
  "bg-brand-lavender",
  "bg-brand-peach",
] as const;

type ConnectedDrivesSectionProps = {
  accounts: AccountStorageRow[];
};

export function ConnectedDrivesSection({ accounts }: ConnectedDrivesSectionProps) {
  if (accounts.length === 0) return null;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-text-primary">
            Connected Drives
          </h2>
          <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-brand-mint/50 px-2 py-0.5 text-[12px] font-semibold text-text-primary">
            {accounts.length}
          </span>
        </div>
        <Link
          href="/accounts"
          className="text-[13px] font-semibold text-text-secondary underline-offset-2 hover:text-text-primary hover:underline"
        >
          View all drives →
        </Link>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4">
        {accounts.map((account, index) => {
          const percent = usagePercent(account.usageBytes, account.limitBytes);
          const healthy = account.status === "healthy";
          const bar = BARS[index % BARS.length]!;

          return (
            <li key={account.id}>
              <Link
                href={`/files?account=${account.id}`}
                className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface-card p-4 transition-colors hover:border-text-muted hover:bg-background"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-strong">
                      <GoogleDriveIcon size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-text-primary">
                        Google Drive
                      </p>
                      <p className="truncate text-[11px] text-text-muted">
                        {account.googleEmail}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      healthy
                        ? "bg-success-500/15 text-success-500"
                        : "bg-warning-500/15 text-warning-500"
                    }`}
                  >
                    {healthy ? "Connected" : "Reconnect"}
                  </span>
                </div>

                {healthy ? (
                  <>
                    <p className="text-[12px] text-text-secondary">
                      <span className="font-semibold text-text-primary">
                        {formatBytes(account.usageBytes)}
                      </span>{" "}
                      used of {formatBytes(account.limitBytes)}
                    </p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
                      <div
                        className={`h-full rounded-full ${bar}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-[12px] text-warning-500">
                    Open Accounts to reconnect.
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
