import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileUploadControlsLazy } from "@/components/files/file-upload-controls-lazy";
import { DriveFolderSidebar } from "@/components/files/drive-folder-sidebar";
import { ProgressiveFileList } from "@/components/files/progressive-file-list";
import { SyncDriveFilesButton } from "@/components/files/sync-drive-files-button";
import { SangamMark } from "@/components/brand/sangam-logo";
import { listConnectedAccounts } from "@/features/accounts/service";
import {
  getDriveFolderByGoogleId,
  listDriveFoldersForUser,
  listFilesForUser,
} from "@/features/files/service";
import { getDriveViewMode } from "@/features/settings/drive-view-mode";
import { getStorageSummary } from "@/features/storage/service";
import { requireSessionUser } from "@/lib/auth/session";
import { FILES_PAGE_SIZE } from "@/lib/constants";
import { ensureAppUser } from "@/lib/users";
import { prisma } from "@/lib/prisma";

type FilesPageProps = {
  searchParams: Promise<{
    account?: string;
    driveFolder?: string;
  }>;
};

export default async function FilesPage({ searchParams }: FilesPageProps) {
  const user = await requireSessionUser();
  await ensureAppUser({ id: user.id, email: user.email });
  const viewMode = await getDriveViewMode(user.id);
  const params = await searchParams;
  const accountFilter = params.account;

  if (viewMode === "managed" && params.driveFolder === "shared") {
    redirect(accountFilter ? `/files?account=${accountFilter}` : "/files");
  }

  const driveFolderId = params.driveFolder ?? "root";

  const [accounts, folders, fileResult, currentFolder, managedRoots] =
    await Promise.all([
      listConnectedAccounts(user.id),
      listDriveFoldersForUser(user.id, {
        accountId: accountFilter,
        parentId: driveFolderId,
        viewMode,
      }),
      listFilesForUser(user.id, {
        accountId: accountFilter,
        driveFolderId,
        limit: FILES_PAGE_SIZE,
        viewMode,
      }),
      getDriveFolderByGoogleId(user.id, driveFolderId, accountFilter),
      prisma.connectedAccount.findMany({
        where: {
          userId: user.id,
          ...(accountFilter ? { id: accountFilter } : {}),
        },
        select: { googleRootFolderId: true },
      }),
    ]);

  const managedRootIds = new Set(
    managedRoots
      .map((a: { googleRootFolderId: string | null }) => a.googleRootFolderId)
      .filter((id): id is string => Boolean(id)),
  );

  const needsReconnect = accounts.some((a) => a.status === "reconnect_required");
  const filteredAccount = accountFilter
    ? (accounts.find((a) => a.id === accountFilter) ?? null)
    : null;

  if (accountFilter && !filteredAccount) {
    return (
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-display-sm">Drive not found</h1>
        <Link
          href="/files"
          className="text-[14px] font-semibold text-text-primary underline-offset-2 hover:underline"
        >
          View all files
        </Link>
      </div>
    );
  }

  const hasAccounts = accounts.length > 0;
  const healthyCount = accounts.filter((a) => a.status === "healthy").length;

  const parentIsManagedRoot =
    currentFolder?.googleParentId &&
    managedRootIds.has(currentFolder.googleParentId);

  const parentHref =
    driveFolderId === "shared"
      ? filteredAccount
        ? `/files?account=${filteredAccount.id}`
        : "/files"
      : parentIsManagedRoot ||
          currentFolder?.googleParentId === "root" ||
          currentFolder?.googleParentId === "shared"
        ? filteredAccount
          ? `/files?account=${filteredAccount.id}`
          : "/files"
        : currentFolder?.googleParentId
          ? `/files?${new URLSearchParams({
              ...(filteredAccount ? { account: filteredAccount.id } : {}),
              driveFolder: currentFolder.googleParentId,
            }).toString()}`
          : filteredAccount
            ? `/files?account=${filteredAccount.id}`
            : "/files";

  const title =
    driveFolderId === "shared"
      ? "Shared with me"
      : driveFolderId !== "root"
        ? (currentFolder?.name ?? "Folder")
        : filteredAccount
          ? filteredAccount.googleEmail
          : viewMode === "managed"
            ? "SangamDrive"
            : "My Drive";

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-semibold tracking-[1.5px] text-text-muted uppercase">
            {viewMode === "managed" ? "Managed folder" : "Google Drive"}
          </p>
          <h1 className="text-display-sm">{title}</h1>
          <p className="max-w-2xl text-[15px] leading-[1.55] text-text-secondary">
            {viewMode === "managed"
              ? "Showing only files inside your SangamDrive folder. Enable Full Drive view in Settings to browse everything."
              : "Browse folders in the side panel. Click a file to preview or play; double-click opens it in Google Drive."}{" "}
            <Link
              href="/settings#settings-drive-visibility"
              className="font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              Change visibility
            </Link>
          </p>
          {driveFolderId !== "root" ? (
            <Link
              href={parentHref}
              className="text-[14px] font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              ← Back
            </Link>
          ) : filteredAccount ? (
            <Link
              href="/files"
              className="text-[14px] font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              ← All accounts
            </Link>
          ) : null}
        </div>
        {healthyCount > 0 || needsReconnect ? (
          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            {healthyCount > 0 ? (
              <Suspense
                fallback={
                  <div className="h-11 w-40 animate-pulse rounded-md bg-border/80" />
                }
              >
                <FilesUploadSlot
                  userId={user.id}
                  lockedAccountId={filteredAccount?.id}
                />
              </Suspense>
            ) : null}
            <SyncDriveFilesButton accountId={filteredAccount?.id} />
          </div>
        ) : null}
      </div>

      {needsReconnect ? (
        <div className="rounded-xl border border-warning-500/30 bg-warning-500/10 px-4 py-3 text-[14px] text-text-secondary">
          Reconnect Google accounts on{" "}
          <Link href="/accounts" className="font-semibold underline-offset-2 hover:underline">
            Accounts
          </Link>{" "}
          for Drive access, then Sync.
        </div>
      ) : null}

      {!hasAccounts ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <SangamMark size={44} className="mx-auto" />
          <h2 className="mt-4 text-[18px] font-semibold text-text-primary">
            Connect Drive first
          </h2>
          <Link
            href="/accounts"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary-500 px-5 text-[14px] font-semibold text-on-primary"
          >
            Go to Accounts
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <DriveFolderSidebar
            folders={folders}
            accountId={filteredAccount?.id}
            driveFolderId={driveFolderId}
            viewMode={viewMode}
            accounts={accounts.map((a) => ({
              id: a.id,
              googleEmail: a.googleEmail,
            }))}
          />
          <ProgressiveFileList
            key={`${filteredAccount?.id ?? "all"}:${driveFolderId}:${viewMode}`}
            initialFiles={fileResult.files}
            initialFolders={folders}
            initialNextCursor={fileResult.nextCursor}
            accountId={filteredAccount?.id}
            driveFolderId={driveFolderId}
            autoSync={healthyCount > 0}
          />
        </div>
      )}
    </div>
  );
}

async function FilesUploadSlot({
  userId,
  lockedAccountId,
}: {
  userId: string;
  lockedAccountId?: string;
}) {
  const summary = await getStorageSummary(userId);
  return (
    <FileUploadControlsLazy
      accounts={summary.accounts}
      lockedAccountId={lockedAccountId}
    />
  );
}
