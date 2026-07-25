import { Suspense } from "react";
import Link from "next/link";
import { ConnectAccountButton } from "@/components/accounts/connect-account-button";
import { ConnectedAccountCard } from "@/components/accounts/connected-account-card";
import { SangamMark } from "@/components/brand/sangam-logo";
import { AccountCardSkeleton } from "@/components/ui/skeleton";
import { listConnectedAccounts } from "@/features/accounts/service";
import { getStorageSummary } from "@/features/storage/service";
import { formatBytes, usagePercent } from "@/lib/format";
import { requireSessionUser } from "@/lib/auth/session";

const ERROR_COPY: Record<string, string> = {
  google_denied: "Google connection was cancelled.",
  missing_code: "Google did not return an authorization code.",
  invalid_state: "Connect session expired. Please try again.",
  missing_refresh_token:
    "Google did not return a refresh token. In Google Account → Security → Third-party access, remove SangamDrive and connect again.",
  connect_failed: "Could not finish connecting Google Drive. Try again.",
};

type AccountsPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AccountsPage({ searchParams }: AccountsPageProps) {
  const user = await requireSessionUser();
  const accounts = await listConnectedAccounts(user.id);
  const params = await searchParams;
  const errorMessage = params.error
    ? (ERROR_COPY[params.error] ?? ERROR_COPY.connect_failed)
    : null;
  const hasAccount = accounts.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-text-primary sm:text-[32px]">
              My Drives
            </h1>
            {hasAccount ? (
              <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-brand-mint/25 px-2.5 py-0.5 text-[13px] font-semibold text-text-primary">
                {accounts.length}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 max-w-xl text-[15px] leading-[1.55] text-text-secondary">
            Connect Google accounts into one hub. File bytes stay on Google —
            SangamDrive only manages access you approve.
          </p>
        </div>
        {hasAccount ? <ConnectAccountButton /> : null}
      </header>

      {errorMessage ? (
        <p
          className="rounded-xl border border-error-500/30 bg-error-500/10 px-4 py-3 text-[14px] text-error-500"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {!hasAccount ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-card px-6 py-14 text-center shadow-xs">
          <SangamMark size={48} className="mx-auto" />
          <h2 className="mt-4 text-[22px] font-semibold text-text-primary">
            Connect your first Drive
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-text-secondary">
            Link the Google accounts whose storage and files you want in
            SangamDrive.
          </p>
          <div className="mt-6 flex justify-center">
            <ConnectAccountButton />
          </div>
        </div>
      ) : (
        <Suspense
          fallback={
            <ul className="grid gap-4 sm:grid-cols-2">
              {accounts.map((a) => (
                <li key={a.id}>
                  <AccountCardSkeleton />
                </li>
              ))}
            </ul>
          }
        >
          <AccountsWithStorage accounts={accounts} userId={user.id} />
        </Suspense>
      )}
    </div>
  );
}

async function AccountsWithStorage({
  userId,
  accounts,
}: {
  userId: string;
  accounts: Awaited<ReturnType<typeof listConnectedAccounts>>;
}) {
  let summary = null;
  try {
    summary = await getStorageSummary(userId);
  } catch {
    summary = null;
  }

  const storageById = new Map(
    (summary?.accounts ?? []).map((row) => [row.id, row] as const),
  );
  const totalPercent = summary
    ? usagePercent(summary.totalUsageBytes, summary.totalLimitBytes)
    : 0;

  return (
    <div className="space-y-6">
      {summary ? (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface-card shadow-xs">
          <div className="grid gap-0 sm:grid-cols-[1fr_auto]">
            <div className="p-5 sm:p-6">
              <p className="text-[12px] font-semibold tracking-[1.2px] text-text-muted uppercase">
                Combined storage
              </p>
              <p className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-text-primary">
                {formatBytes(summary.totalUsageBytes)}
                <span className="text-[16px] font-medium text-text-muted">
                  {" "}
                  / {formatBytes(summary.totalLimitBytes)}
                </span>
              </p>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-strong">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-lavender via-brand-mint to-brand-ochre"
                  style={{ width: `${totalPercent}%` }}
                />
              </div>
              <p className="mt-2 text-[13px] text-text-secondary">
                {totalPercent}% used · {formatBytes(summary.totalFreeBytes)} free
                across {accounts.length} drive
                {accounts.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-border bg-surface/60 px-5 py-4 sm:border-t-0 sm:border-l sm:px-6">
              <Link
                href="/files"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface-card px-4 text-[13px] font-semibold text-text-primary transition-colors hover:bg-background"
              >
                Browse files
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-[13px] font-semibold text-text-secondary transition-colors hover:text-text-primary"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {accounts.map((account, index) => (
          <li key={account.id}>
            <ConnectedAccountCard
              account={account}
              storage={storageById.get(account.id)}
              accentIndex={index}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
