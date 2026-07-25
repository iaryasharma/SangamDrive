"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Folder, FolderPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicVirtualFolder } from "@/features/folders/service";

type VirtualFoldersPanelProps = {
  folders: PublicVirtualFolder[];
  accountId?: string;
  currentFolderId?: string | null;
};

function filesHref(accountId?: string, folderId?: string | null) {
  const params = new URLSearchParams();
  if (accountId) params.set("account", accountId);
  if (folderId) params.set("folder", folderId);
  const q = params.toString();
  return q ? `/files?${q}` : "/files";
}

export function VirtualFoldersPanel({
  folders,
  accountId,
  currentFolderId,
}: VirtualFoldersPanelProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createFolder() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          parentId: currentFolderId ?? null,
        }),
      });
      const body = (await response.json()) as { error?: { message: string } };
      if (!response.ok) {
        setError(body.error?.message ?? "Could not create folder.");
        setPending(false);
        return;
      }
      setName("");
      setPending(false);
      router.refresh();
    } catch {
      setError("Could not create folder.");
      setPending(false);
    }
  }

  async function removeFolder(folderId: string) {
    if (!window.confirm("Delete this virtual folder? Files stay in Drive.")) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/folders/${folderId}`, {
        method: "DELETE",
      });
      if (!response.ok && response.status !== 204) {
        const body = (await response.json()) as { error?: { message: string } };
        setError(body.error?.message ?? "Could not delete folder.");
        setPending(false);
        return;
      }
      setPending(false);
      router.push(filesHref(accountId, null));
      router.refresh();
    } catch {
      setError("Could not delete folder.");
      setPending(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-text-primary">
            Virtual folders
          </p>
          <p className="text-[13px] text-text-muted">
            Optional labels in SangamDrive only — they do not move files on
            Google Drive.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New folder name"
            className="h-10 min-w-[10rem] flex-1 rounded-md border border-border bg-surface-card px-3 text-[14px] text-text-primary outline-none focus:border-primary-500"
            disabled={pending}
            onKeyDown={(e) => {
              if (e.key === "Enter") void createFolder();
            }}
          />
          <Button
            type="button"
            variant="secondary"
            className="gap-2"
            disabled={pending || !name.trim()}
            onClick={() => void createFolder()}
          >
            <FolderPlus className="size-4" aria-hidden />
            Create
          </Button>
        </div>
      </div>

      {error ? (
        <p className="mt-2 text-[13px] text-error-500" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={filesHref(accountId, null)}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold transition-colors ${
            !currentFolderId
              ? "bg-primary-500/15 text-text-primary"
              : "bg-surface-card text-text-secondary hover:text-text-primary"
          }`}
        >
          <Folder className="size-4" aria-hidden />
          All files
        </Link>
        {folders.map((folder) => (
          <div key={folder.id} className="inline-flex items-center gap-1">
            <Link
              href={filesHref(accountId, folder.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold transition-colors ${
                currentFolderId === folder.id
                  ? "bg-primary-500/15 text-text-primary"
                  : "bg-surface-card text-text-secondary hover:text-text-primary"
              }`}
            >
              <Folder className="size-4" aria-hidden />
              {folder.name}
            </Link>
            <button
              type="button"
              className="rounded-md p-2 text-text-muted hover:bg-error-500/10 hover:text-error-500"
              aria-label={`Delete ${folder.name}`}
              disabled={pending}
              onClick={() => void removeFolder(folder.id)}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
