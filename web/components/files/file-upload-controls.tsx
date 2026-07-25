"use client";

import { useMemo, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  classifyApiError,
  StatusBanner,
  type ApiErrorKind,
} from "@/components/ui/status-banner";
import { useUploadQueue } from "@/components/uploads/upload-queue";
import type { AccountStorageRow } from "@/features/storage/types";
import { pickMostFreeAccount } from "@/features/storage/pick";
import { formatBytes } from "@/lib/format";

type FileUploadControlsProps = {
  accounts: AccountStorageRow[];
  /** When set, lock upload to this account (volume view). */
  lockedAccountId?: string;
  disabled?: boolean;
};

const AUTO_MOST_FREE = "__auto_most_free__";

export function FileUploadControls({
  accounts,
  lockedAccountId,
  disabled,
}: FileUploadControlsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { enqueueMany, maxUploadBytes, activeCount } = useUploadQueue();
  const healthy = useMemo(
    () => accounts.filter((a) => a.status === "healthy"),
    [accounts],
  );

  const defaultTarget = lockedAccountId ?? AUTO_MOST_FREE;
  const [target, setTarget] = useState(defaultTarget);
  const [pendingPick, setPendingPick] = useState(false);
  const [errorKind, setErrorKind] = useState<ApiErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function resolveAccountId(): Promise<string | null> {
    if (lockedAccountId) return lockedAccountId;
    if (target !== AUTO_MOST_FREE) return target;

    const response = await fetch("/api/storage-summary?refresh=1");
    if (!response.ok) return pickMostFreeAccount(healthy)?.id ?? null;
    const summary = (await response.json()) as { accounts: AccountStorageRow[] };
    return pickMostFreeAccount(summary.accounts)?.id ?? null;
  }

  async function onFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    setPendingPick(true);
    setErrorKind(null);
    setErrorMessage(null);

    try {
      const accountId = await resolveAccountId();
      if (!accountId) {
        setErrorKind("generic");
        setErrorMessage("No healthy Drive available for upload.");
        return;
      }

      const files = Array.from(fileList);
      enqueueMany(
        files.map((file) => ({
          file,
          connectedAccountId: accountId,
        })),
      );
    } catch (error) {
      setErrorKind(
        classifyApiError({
          message: error instanceof Error ? error.message : undefined,
        }),
      );
      setErrorMessage(
        error instanceof Error ? error.message : "Could not start upload.",
      );
    } finally {
      setPendingPick(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (healthy.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 sm:items-end">
      {!lockedAccountId ? (
        <label className="flex flex-col gap-1.5 text-[13px] leading-[1.4] font-medium text-text-secondary">
          Upload to
          <select
            className="h-11 min-w-[220px] rounded-md border border-border bg-background px-3 text-[14px] text-text-primary focus-visible:border-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-surface-strong"
            value={target}
            disabled={disabled || pendingPick}
            onChange={(event) => setTarget(event.target.value)}
          >
            <option value={AUTO_MOST_FREE}>Auto · most free space</option>
            {healthy.map((account) => (
              <option key={account.id} value={account.id}>
                {account.googleEmail}
                {account.freeBytes
                  ? ` (${formatBytes(account.freeBytes)} free)`
                  : ""}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        disabled={disabled || pendingPick}
        onChange={(event) => onFilesSelected(event.target.files)}
      />
      <Button
        type="button"
        className="gap-2"
        disabled={disabled || pendingPick}
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud className="size-4" aria-hidden />
        {pendingPick
          ? "Starting…"
          : activeCount > 0
            ? "Upload more"
            : "Upload files"}
      </Button>
      <p className="text-[12px] leading-[1.4] text-text-muted">
        Uploads continue in the background. Max{" "}
        {formatBytes(String(maxUploadBytes))} per file.
      </p>
      {errorKind ? (
        <StatusBanner
          kind={errorKind}
          message={errorMessage}
          className="max-w-sm sm:text-left"
        />
      ) : null}
    </div>
  );
}
