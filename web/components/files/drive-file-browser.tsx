"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Folder, LayoutGrid, List } from "lucide-react";
import dynamic from "next/dynamic";
import { FileMimeIcon } from "@/components/files/file-mime-icon";
import type { DriveNavFolder, PublicFile } from "@/features/files/service";
import { formatBytes } from "@/lib/format";

const FilePreviewDialog = dynamic(
  () =>
    import("@/components/files/file-preview-dialog").then(
      (m) => m.FilePreviewDialog,
    ),
  { ssr: false },
);

type DriveFileBrowserProps = {
  files: PublicFile[];
  folders?: DriveNavFolder[];
  accountId?: string;
};

type ViewMode = "grid" | "list";

function Thumb({ file }: { file: PublicFile }) {
  const [src, setSrc] = useState(`/api/files/${file.id}/thumbnail?size=400`);
  const [failed, setFailed] = useState(false);
  const contentSrc = `/api/files/${file.id}/content`;
  const isImage = file.mimeType.startsWith("image/");

  if (failed) {
    return (
      <div className="flex size-full items-center justify-center bg-surface-strong/60">
        <FileMimeIcon mimeType={file.mimeType} className="size-10 text-text-muted" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt=""
      loading="lazy"
      className="size-full object-cover"
      onError={() => {
        if (isImage && src !== contentSrc) {
          setSrc(contentSrc);
          return;
        }
        setFailed(true);
      }}
    />
  );
}

function hrefForFolder(accountId: string | undefined, googleFolderId: string) {
  const params = new URLSearchParams();
  if (accountId) params.set("account", accountId);
  params.set("driveFolder", googleFolderId);
  return `/files?${params.toString()}`;
}

export function DriveFileBrowser({
  files,
  folders = [],
  accountId,
}: DriveFileBrowserProps) {
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("grid");
  const [selected, setSelected] = useState<PublicFile | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openInDrive(file: PublicFile) {
    setBusyId(file.id);
    setError(null);
    try {
      const response = await fetch(`/api/files/${file.id}`);
      const body = (await response.json()) as {
        webViewLink?: string;
        error?: { message: string };
      };
      if (!response.ok || !body.webViewLink) {
        setError(body.error?.message ?? "Could not open file.");
        setBusyId(null);
        return;
      }
      window.open(body.webViewLink, "_blank", "noopener,noreferrer");
      setBusyId(null);
    } catch {
      setError("Could not open file.");
      setBusyId(null);
    }
  }

  async function deleteFile(file: PublicFile) {
    const confirmed = window.confirm(
      `Delete “${file.name}” from Google Drive and SangamDrive?`,
    );
    if (!confirmed) return;

    setBusyId(file.id);
    setError(null);
    try {
      const response = await fetch(`/api/files/${file.id}`, { method: "DELETE" });
      const body = (await response.json()) as { error?: { message: string } };
      if (!response.ok) {
        setError(body.error?.message ?? "Could not delete file.");
        setBusyId(null);
        return;
      }
      setSelected(null);
      setBusyId(null);
      router.refresh();
    } catch {
      setError("Could not delete file.");
      setBusyId(null);
    }
  }

  const empty = files.length === 0 && folders.length === 0;
  const sortedFolders = [...folders].sort((a, b) => {
    if (a.ownedByMe !== b.ownedByMe) return a.ownedByMe ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-text-muted">
          {folders.length > 0
            ? `${folders.length} folder${folders.length === 1 ? "" : "s"}`
            : null}
          {folders.length > 0 && files.length > 0 ? " · " : null}
          {files.length} file{files.length === 1 ? "" : "s"}
        </p>
        <div
          className="inline-flex rounded-lg border border-border bg-surface-card p-0.5"
          role="group"
          aria-label="View mode"
        >
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              view === "grid"
                ? "bg-surface-strong text-text-primary"
                : "text-text-muted hover:text-text-primary"
            }`}
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
          >
            <LayoutGrid className="size-4" aria-hidden />
            Grid
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              view === "list"
                ? "bg-surface-strong text-text-primary"
                : "text-text-muted hover:text-text-primary"
            }`}
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <List className="size-4" aria-hidden />
            List
          </button>
        </div>
      </div>

      {error ? (
        <p
          className="rounded-md border border-error-500/30 bg-error-500/10 px-3 py-2 text-[14px] leading-5 text-error-500"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {empty ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <h2 className="text-[18px] font-semibold text-text-primary">
            This folder is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-text-secondary">
            Sync from Drive to load files and folders, or upload into this
            location.
          </p>
        </div>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {sortedFolders.map((folder) => (
            <li key={folder.id}>
              <button
                type="button"
                className="group flex w-full flex-col overflow-hidden rounded-xl border border-transparent bg-surface-card text-left transition-colors hover:border-border hover:bg-surface"
                onClick={() =>
                  router.push(
                    hrefForFolder(
                      accountId ?? folder.connectedAccountId,
                      folder.googleFileId,
                    ),
                  )
                }
              >
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-surface-strong/50">
                  <Folder className="size-12 text-text-muted" aria-hidden />
                </div>
                <div className="px-2.5 py-2.5">
                  <p className="truncate text-[13px] font-medium text-text-primary">
                    {folder.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {folder.ownedByMe ? "Folder" : "Shared folder"}
                  </p>
                </div>
              </button>
            </li>
          ))}
          {files.map((file) => (
            <li key={file.id}>
              <button
                type="button"
                className="group flex w-full flex-col overflow-hidden rounded-xl border border-transparent bg-surface-card text-left transition-colors hover:border-border hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                onClick={() => setSelected(file)}
                onDoubleClick={() => void openInDrive(file)}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-strong/50">
                  <Thumb file={file} />
                </div>
                <div className="px-2.5 py-2.5">
                  <p className="truncate text-[13px] font-medium text-text-primary">
                    {file.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">
                    {formatBytes(file.sizeBytes)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface-card">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-border bg-surface text-[12px] font-semibold tracking-wide text-text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="hidden px-4 py-3 md:table-cell">Owner</th>
                <th className="hidden px-4 py-3 sm:table-cell">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedFolders.map((folder) => (
                <tr
                  key={folder.id}
                  className="cursor-pointer hover:bg-surface"
                  onClick={() =>
                    router.push(
                      hrefForFolder(
                        accountId ?? folder.connectedAccountId,
                        folder.googleFileId,
                      ),
                    )
                  }
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-md bg-surface-strong/60">
                        <Folder className="size-5 text-text-muted" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-medium text-text-primary">
                          {folder.name}
                        </span>
                        {!folder.ownedByMe ? (
                          <p className="text-[12px] text-text-muted">Shared</p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-2.5 text-text-muted md:table-cell">
                    {folder.ownedByMe ? "You" : "Shared"}
                  </td>
                  <td className="hidden px-4 py-2.5 text-text-muted sm:table-cell">
                    —
                  </td>
                </tr>
              ))}
              {files.map((file) => (
                <tr
                  key={file.id}
                  className="cursor-pointer hover:bg-surface"
                  onClick={() => setSelected(file)}
                  onDoubleClick={() => void openInDrive(file)}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="size-10 shrink-0 overflow-hidden rounded-md bg-surface-strong/60">
                        <Thumb file={file} />
                      </div>
                      <span className="truncate font-medium text-text-primary">
                        {file.name}
                      </span>
                    </div>
                  </td>
                  <td className="hidden truncate px-4 py-2.5 text-text-muted md:table-cell">
                    {file.googleEmail}
                  </td>
                  <td className="hidden whitespace-nowrap px-4 py-2.5 text-text-muted sm:table-cell">
                    {formatBytes(file.sizeBytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected ? (
        <FilePreviewDialog
          file={selected}
          open
          busy={busyId === selected.id}
          onClose={() => setSelected(null)}
          onOpenInDrive={() => void openInDrive(selected)}
          onDelete={() => void deleteFile(selected)}
        />
      ) : null}
    </div>
  );
}

/** @deprecated */
export function FileList({ files }: { files: PublicFile[] }) {
  return <DriveFileBrowser files={files} />;
}
