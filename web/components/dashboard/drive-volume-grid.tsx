import Link from "next/link";
import { GoogleDriveIcon } from "@/components/icons/brand";
import type { AccountStorageRow } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

type DriveVolumeGridProps = {
  accounts: AccountStorageRow[];
};

export function DriveVolumeGrid({ accounts }: DriveVolumeGridProps) {
  if (accounts.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
            This PC
          </p>
          <h2 className="mt-1 text-[20px] leading-[1.3] font-semibold tracking-[-0.02em] text-text-primary">
            Connected drives
          </h2>
        </div>
        <Link
          href="/accounts"
          className="text-[14px] font-semibold text-text-primary underline-offset-2 hover:underline"
        >
          Manage
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {accounts.map((account) => {
          const percent = usagePercent(account.usageBytes, account.limitBytes);
          const isHealthy = account.status === "healthy";

          return (
            <li key={account.id}>
              <Link
                href={`/files?account=${account.id}`}
                className="flex h-full flex-col gap-4 rounded-xl border border-border bg-surface-card p-5 transition-colors duration-150 hover:border-text-muted hover:bg-surface"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-surface-strong">
                    <GoogleDriveIcon size={28} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] leading-[1.4] font-semibold text-text-primary">
                      {account.googleEmail}
                    </p>
                    <p className="mt-1 text-[13px] leading-[1.4] text-text-muted">
                      Google Drive ·{" "}
                      {isHealthy ? "Ready" : "Reconnect required"}
                    </p>
                  </div>
                </div>

                {isHealthy ? (
                  <>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-surface-strong"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Storage used on ${account.googleEmail}`}
                    >
                      <div
                        className="h-full rounded-full bg-brand-teal transition-[width] duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className="text-[13px] leading-[1.4] text-text-secondary">
                      {formatBytes(account.usageBytes)} used of{" "}
                      {formatBytes(account.limitBytes)} ·{" "}
                      {formatBytes(account.freeBytes)} free
                    </p>
                  </>
                ) : (
                  <p className="text-[13px] leading-[1.4] text-warning-500">
                    Open Accounts to reconnect this drive.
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
