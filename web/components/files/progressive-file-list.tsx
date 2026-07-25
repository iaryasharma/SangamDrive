"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileListSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { DriveNavFolder, PublicFile } from "@/features/files/service";
import { FILES_PAGE_SIZE } from "@/lib/constants";

const DriveFileBrowser = dynamic(
  () =>
    import("@/components/files/drive-file-browser").then(
      (m) => m.DriveFileBrowser,
    ),
  {
    loading: () => <FileListSkeleton rows={8} />,
  },
);

type ProgressiveFileListProps = {
  initialFiles: PublicFile[];
  initialFolders: DriveNavFolder[];
  initialNextCursor: string | null;
  accountId?: string;
  driveFolderId?: string;
  autoSync?: boolean;
};

export function ProgressiveFileList({
  initialFiles,
  initialFolders,
  initialNextCursor,
  accountId,
  driveFolderId = "root",
  autoSync = true,
}: ProgressiveFileListProps) {
  const router = useRouter();
  const [files, setFiles] = useState(initialFiles);
  const [folders, setFolders] = useState(initialFolders);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [syncing, setSyncing] = useState(autoSync);
  const [loadingMore, setLoadingMore] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ran = useRef(false);

  // Re-sync from the server props when navigation swaps them in. Adjusting
  // state during render (vs. an effect) avoids an extra render pass.
  const [propsSnapshot, setPropsSnapshot] = useState({
    initialFiles,
    initialFolders,
    initialNextCursor,
  });
  if (
    propsSnapshot.initialFiles !== initialFiles ||
    propsSnapshot.initialFolders !== initialFolders ||
    propsSnapshot.initialNextCursor !== initialNextCursor
  ) {
    setPropsSnapshot({ initialFiles, initialFolders, initialNextCursor });
    setFiles(initialFiles);
    setFolders(initialFolders);
    setNextCursor(initialNextCursor);
  }

  useEffect(() => {
    if (!autoSync || ran.current) return;
    ran.current = true;

    let cancelled = false;

    async function run() {
      setSyncing(true);
      setSyncError(null);
      try {
        const syncRes = await fetch("/api/files/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(accountId ? { accountId } : {}),
        });
        const syncBody = (await syncRes.json()) as {
          error?: { message: string };
          failedAccounts?: string[];
        };
        if (!syncRes.ok) {
          if (!cancelled) {
            setSyncError(
              syncBody.error?.message ?? "Could not sync from Google Drive.",
            );
            setSyncing(false);
          }
          return;
        }

        const fileParams = new URLSearchParams({
          limit: String(FILES_PAGE_SIZE),
          driveFolderId,
        });
        if (accountId) fileParams.set("accountId", accountId);

        const folderParams = new URLSearchParams({ parentId: driveFolderId });
        if (accountId) folderParams.set("accountId", accountId);

        const [listRes, folderRes] = await Promise.all([
          fetch(`/api/files?${fileParams.toString()}`),
          fetch(`/api/drive-folders?${folderParams.toString()}`),
        ]);

        const listBody = (await listRes.json()) as {
          files?: PublicFile[];
          nextCursor?: string | null;
          error?: { message: string };
        };
        const folderBody = (await folderRes.json()) as {
          folders?: DriveNavFolder[];
        };

        if (!cancelled && listRes.ok && listBody.files) {
          setFiles(listBody.files);
          setNextCursor(listBody.nextCursor ?? null);
        }
        if (!cancelled && folderRes.ok && folderBody.folders) {
          setFolders(folderBody.folders);
        }

        if (!cancelled) {
          startTransition(() => router.refresh());
        }

        if (
          !cancelled &&
          syncBody.failedAccounts &&
          syncBody.failedAccounts.length > 0
        ) {
          setSyncError(
            `Reconnect needed: ${syncBody.failedAccounts.join(", ")}.`,
          );
        }
      } catch {
        if (!cancelled) setSyncError("Network error while syncing Drive.");
      } finally {
        if (!cancelled) setSyncing(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [accountId, autoSync, driveFolderId, router]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setSyncError(null);
    try {
      const fileParams = new URLSearchParams({
        limit: String(FILES_PAGE_SIZE),
        driveFolderId,
        cursor: nextCursor,
      });
      if (accountId) fileParams.set("accountId", accountId);

      const listRes = await fetch(`/api/files?${fileParams.toString()}`);
      const listBody = (await listRes.json()) as {
        files?: PublicFile[];
        nextCursor?: string | null;
        error?: { message: string };
      };
      if (!listRes.ok || !listBody.files) {
        setSyncError(listBody.error?.message ?? "Could not load more files.");
        return;
      }
      setFiles((prev) => {
        const seen = new Set(prev.map((f) => f.id));
        const appended = listBody.files!.filter((f) => !seen.has(f.id));
        return [...prev, ...appended];
      });
      setNextCursor(listBody.nextCursor ?? null);
    } catch {
      setSyncError("Network error while loading more files.");
    } finally {
      setLoadingMore(false);
    }
  }

  const showSkeleton = syncing || pending;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      {syncError ? (
        <p
          className="rounded-md border border-warning-500/30 bg-warning-500/10 px-3 py-2 text-[13px] leading-5 text-text-secondary"
          role="status"
        >
          {syncError}
        </p>
      ) : null}

      <DriveFileBrowser
        files={files}
        folders={folders}
        accountId={accountId}
      />

      {nextCursor ? (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            variant="secondary"
            disabled={loadingMore || syncing}
            onClick={() => void loadMore()}
          >
            {loadingMore ? "Loading…" : "Load more files"}
          </Button>
        </div>
      ) : null}

      {showSkeleton ? (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] text-text-muted" role="status">
            Syncing Google Drive…
          </p>
          <FileListSkeleton rows={6} />
        </div>
      ) : null}
    </div>
  );
}
