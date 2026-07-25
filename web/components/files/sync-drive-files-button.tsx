"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  classifyApiError,
  StatusBanner,
  type ApiErrorKind,
} from "@/components/ui/status-banner";

type SyncDriveFilesButtonProps = {
  accountId?: string;
};

export function SyncDriveFilesButton({ accountId }: SyncDriveFilesButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<ApiErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function sync() {
    setPending(true);
    setErrorKind(null);
    setErrorMessage(null);
    setMessage(null);
    try {
      const response = await fetch("/api/files/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(accountId ? { accountId } : {}),
      });
      const body = (await response.json()) as {
        synced?: number;
        failedAccounts?: string[];
        capped?: boolean;
        mode?: "managed" | "full";
        error?: { code?: string; message: string };
      };
      if (!response.ok) {
        setErrorKind(
          classifyApiError({
            code: body.error?.code,
            message: body.error?.message,
            status: response.status,
          }),
        );
        setErrorMessage(body.error?.message ?? null);
        setPending(false);
        return;
      }
      const failNote =
        body.failedAccounts && body.failedAccounts.length > 0
          ? ` (${body.failedAccounts.length} account need reconnect)`
          : "";
      const capNote = body.capped
        ? " Sync stopped at the per-account safety cap — remaining files were not imported."
        : "";
      const modeNote =
        body.mode === "managed"
          ? " (SangamDrive folder only)"
          : body.mode === "full"
            ? " (full Drive)"
            : "";
      setMessage(
        body.synced === 0
          ? `No files found${modeNote} (or reconnect is required).`
          : `Synced ${body.synced} file${body.synced === 1 ? "" : "s"}${modeNote}.${failNote}${capNote}`,
      );
      setPending(false);
      router.refresh();
    } catch {
      setErrorKind("network_error");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <Button
        type="button"
        variant="secondary"
        className="gap-2"
        disabled={pending}
        onClick={sync}
      >
        <RefreshCw
          className={`size-4 ${pending ? "animate-spin" : ""}`}
          aria-hidden
        />
        {pending ? "Syncing…" : "Sync from Drive"}
      </Button>
      {message ? (
        <p className="text-[13px] leading-[1.4] text-text-muted" role="status">
          {message}
        </p>
      ) : null}
      {errorKind ? (
        <StatusBanner
          kind={errorKind}
          message={errorMessage}
          className="max-w-sm"
        />
      ) : null}
    </div>
  );
}
