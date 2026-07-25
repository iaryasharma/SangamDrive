import { Suspense } from "react";
import { ConnectAccountButton } from "@/components/accounts/connect-account-button";
import { ConnectedDrivesSection } from "@/components/dashboard/connected-drives-section";
import { DashboardHubHero } from "@/components/dashboard/dashboard-hub-hero";
import { DashboardRightPanel } from "@/components/dashboard/dashboard-right-panel";
import { RecentFilesList } from "@/components/dashboard/recent-files-list";
import { RefreshStorageButton } from "@/components/dashboard/refresh-storage-button";
import { SangamMark } from "@/components/brand/sangam-logo";
import { listFilesForUser } from "@/features/files/service";
import { getStorageSummary } from "@/features/storage/service";
import { listConnectedAccounts } from "@/features/accounts/service";
import { requireSessionUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:max-w-none lg:flex-row lg:items-start lg:gap-6 lg:px-6 lg:py-7 xl:px-8">
      <div className="min-w-0 flex-1 space-y-6">
        <Suspense
          fallback={
            <div className="h-[240px] animate-pulse rounded-2xl bg-surface-card" />
          }
        >
          <DashboardMain />
        </Suspense>
      </div>

      <div className="hidden lg:sticky lg:top-6 lg:block">
        <div className="mb-4 flex justify-end">
          <Suspense fallback={null}>
            <DashboardRefresh />
          </Suspense>
        </div>
        <Suspense
          fallback={
            <div className="h-[420px] w-[280px] animate-pulse rounded-2xl bg-surface-card" />
          }
        >
          <DashboardAside />
        </Suspense>
      </div>
    </div>
  );
}

async function DashboardRefresh() {
  const user = await requireSessionUser();
  const accounts = await listConnectedAccounts(user.id);
  if (accounts.length === 0) return null;
  return <RefreshStorageButton />;
}

async function DashboardMain() {
  const user = await requireSessionUser();
  const accounts = await listConnectedAccounts(user.id);

  if (accounts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface-card px-6 py-14 text-center">
        <SangamMark size={48} className="mx-auto" />
        <h2 className="mt-4 text-[22px] font-semibold text-text-primary">
          Connect your first Drive
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-text-secondary">
          Link Google accounts to build your hub — combined storage, one file
          list, uploads that stay in Google.
        </p>
        <div className="mt-6 flex justify-center">
          <ConnectAccountButton label="Connect Google Drive" />
        </div>
      </div>
    );
  }

  let summary = null;
  try {
    summary = await getStorageSummary(user.id);
  } catch {
    summary = null;
  }

  const recent = await listFilesForUser(user.id, { limit: 6 });
  const driveRows =
    summary?.accounts ??
    accounts.map((account) => ({
      id: account.id,
      googleEmail: account.googleEmail,
      status: account.status,
      limitBytes: null,
      usageBytes: "0",
      freeBytes: null,
    }));

  return (
    <>
      <div className="flex justify-end lg:hidden">
        <RefreshStorageButton />
      </div>
      <DashboardHubHero accounts={driveRows} />
      <ConnectedDrivesSection accounts={driveRows} />
      {recent.files.length > 0 ? (
        <RecentFilesList files={recent.files} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-[14px] text-text-secondary">
          No recent files yet — sync from Drive or upload.
        </div>
      )}
      <div className="lg:hidden">
        <DashboardRightPanel summary={summary} />
      </div>
    </>
  );
}

async function DashboardAside() {
  const user = await requireSessionUser();
  const accounts = await listConnectedAccounts(user.id);
  if (accounts.length === 0) return null;
  let summary = null;
  try {
    summary = await getStorageSummary(user.id);
  } catch {
    summary = null;
  }
  return <DashboardRightPanel summary={summary} />;
}
