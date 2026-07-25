"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Folder, HardDrive, Home, Users } from "lucide-react";
import type { DriveNavFolder } from "@/features/files/service";

type DriveFolderSidebarProps = {
  folders: DriveNavFolder[];
  accountId?: string;
  driveFolderId: string;
  accounts: { id: string; googleEmail: string }[];
  /** managed hides Shared with me and renames root. */
  viewMode?: "managed" | "full";
};

function filesHref(opts: {
  accountId?: string;
  driveFolderId?: string;
}) {
  const params = new URLSearchParams();
  if (opts.accountId) params.set("account", opts.accountId);
  if (opts.driveFolderId && opts.driveFolderId !== "root") {
    params.set("driveFolder", opts.driveFolderId);
  }
  const q = params.toString();
  return q ? `/files?${q}` : "/files";
}

function FolderLink({
  folder,
  accountId,
  active,
}: {
  folder: DriveNavFolder;
  accountId?: string;
  active: boolean;
}) {
  return (
    <Link
      href={filesHref({
        accountId: accountId ?? folder.connectedAccountId,
        driveFolderId: folder.googleFileId,
      })}
      className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
        active
          ? "bg-primary-500/12 text-text-primary"
          : "text-text-secondary hover:bg-surface hover:text-text-primary"
      }`}
      title={folder.name}
    >
      <Folder className="size-4 shrink-0 text-text-muted" aria-hidden />
      <span className="truncate">{folder.name}</span>
    </Link>
  );
}

export function DriveFolderSidebar({
  folders,
  accountId,
  driveFolderId,
  accounts,
  viewMode = "full",
}: DriveFolderSidebarProps) {
  const { mine, shared } = useMemo(() => {
    const mineFolders: DriveNavFolder[] = [];
    const sharedFolders: DriveNavFolder[] = [];
    for (const folder of folders) {
      if (folder.ownedByMe || viewMode === "managed") mineFolders.push(folder);
      else sharedFolders.push(folder);
    }
    mineFolders.sort((a, b) => a.name.localeCompare(b.name));
    sharedFolders.sort((a, b) => a.name.localeCompare(b.name));
    return { mine: mineFolders, shared: sharedFolders };
  }, [folders, viewMode]);

  const atRoot = driveFolderId === "root";
  const atShared = driveFolderId === "shared";
  const managed = viewMode === "managed";

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-64 xl:w-72">
      <div className="rounded-xl border border-border bg-surface-card p-3">
        <p className="px-2 pb-2 text-[11px] font-semibold tracking-[1.2px] text-text-muted uppercase">
          Locations
        </p>
        <nav className="flex flex-col gap-0.5" aria-label="Drive locations">
          <Link
            href={filesHref({ accountId })}
            className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
              atRoot
                ? "bg-primary-500/12 text-text-primary"
                : "text-text-secondary hover:bg-surface hover:text-text-primary"
            }`}
          >
            <Home className="size-4 shrink-0" aria-hidden />
            {managed ? "SangamDrive" : "My Drive"}
          </Link>
          {!managed ? (
            <Link
              href={filesHref({ accountId, driveFolderId: "shared" })}
              className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                atShared
                  ? "bg-primary-500/12 text-text-primary"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              <Users className="size-4 shrink-0" aria-hidden />
              Shared with me
            </Link>
          ) : null}

          {atRoot || atShared ? (
            <>
              {mine.length > 0 && atRoot ? (
                <div className="mt-3 flex flex-col gap-0.5">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[1.1px] text-text-muted uppercase">
                    My folders
                  </p>
                  {mine.map((folder) => (
                    <FolderLink
                      key={folder.id}
                      folder={folder}
                      accountId={accountId}
                      active={driveFolderId === folder.googleFileId}
                    />
                  ))}
                </div>
              ) : null}

              {shared.length > 0 ? (
                <div className="mt-3 flex flex-col gap-0.5">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[1.1px] text-text-muted uppercase">
                    {atShared ? "Shared folders" : "Shared with me"}
                  </p>
                  {shared.map((folder) => (
                    <FolderLink
                      key={folder.id}
                      folder={folder}
                      accountId={accountId}
                      active={driveFolderId === folder.googleFileId}
                    />
                  ))}
                </div>
              ) : null}

              {mine.length === 0 && shared.length === 0 ? (
                <p className="px-2.5 py-2 text-[12px] text-text-muted">
                  No folders here yet. Sync from Drive to load folder structure.
                </p>
              ) : null}
            </>
          ) : (
            <div className="mt-3 flex flex-col gap-0.5">
              {mine.length > 0 ? (
                <>
                  <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[1.1px] text-text-muted uppercase">
                    Folders
                  </p>
                  {mine.map((folder) => (
                    <FolderLink
                      key={folder.id}
                      folder={folder}
                      accountId={accountId}
                      active={driveFolderId === folder.googleFileId}
                    />
                  ))}
                </>
              ) : null}
              {shared.length > 0 ? (
                <>
                  <p className="mt-2 px-2.5 pb-1 text-[11px] font-semibold tracking-[1.1px] text-text-muted uppercase">
                    Shared here
                  </p>
                  {shared.map((folder) => (
                    <FolderLink
                      key={folder.id}
                      folder={folder}
                      accountId={accountId}
                      active={driveFolderId === folder.googleFileId}
                    />
                  ))}
                </>
              ) : null}
              {mine.length === 0 && shared.length === 0 ? (
                <p className="px-2.5 py-2 text-[12px] text-text-muted">
                  No subfolders in this location.
                </p>
              ) : null}
            </div>
          )}
        </nav>
      </div>

      {accounts.length > 1 ? (
        <div className="rounded-xl border border-border bg-surface-card p-3">
          <p className="px-2 pb-2 text-[11px] font-semibold tracking-[1.2px] text-text-muted uppercase">
            Accounts
          </p>
          <nav className="flex flex-col gap-0.5" aria-label="Drive accounts">
            <Link
              href="/files"
              className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                !accountId
                  ? "bg-primary-500/12 text-text-primary"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              <HardDrive className="size-4" aria-hidden />
              All accounts
            </Link>
            {accounts.map((account) => (
              <Link
                key={account.id}
                href={filesHref({ accountId: account.id })}
                className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                  accountId === account.id
                    ? "bg-primary-500/12 text-text-primary"
                    : "text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
              >
                <HardDrive className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{account.googleEmail}</span>
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </aside>
  );
}
