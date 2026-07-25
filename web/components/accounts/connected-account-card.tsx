"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { FolderOpen, Shield, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ConnectAccountButton } from "@/components/accounts/connect-account-button";
import { GoogleDriveIcon } from "@/components/icons/brand";
import type { PublicConnectedAccount } from "@/features/accounts/service";
import type { AccountStorageRow } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

const ACCENT_BARS = [
  "bg-brand-mint",
  "bg-brand-ochre",
  "bg-brand-pink",
  "bg-brand-lavender",
  "bg-brand-peach",
] as const;

type ConnectedAccountCardProps = {
  account: PublicConnectedAccount;
  storage?: AccountStorageRow;
  accentIndex?: number;
};

export function ConnectedAccountCard({
  account,
  storage,
  accentIndex = 0,
}: ConnectedAccountCardProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHealthy = account.status === "healthy";
  const isManagedOnly = account.accessMode === "managed";
  const percent = storage
    ? usagePercent(storage.usageBytes, storage.limitBytes)
    : 0;
  const bar = ACCENT_BARS[accentIndex % ACCENT_BARS.length]!;

  const closeConfirm = useCallback(() => {
    if (!pending) setConfirmOpen(false);
  }, [pending]);

  async function confirmDisconnect() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/accounts/${account.id}`, {
        method: "DELETE",
      });
      const body = (await response.json()) as {
        error?: { message: string };
      };
      if (!response.ok) {
        setError(body.error?.message ?? "Could not disconnect account.");
        setPending(false);
        setConfirmOpen(false);
        return;
      }
      setConfirmOpen(false);
      router.refresh();
    } catch {
      setError("Could not disconnect account.");
      setPending(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <article className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-surface-card p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-strong">
              <GoogleDriveIcon size={24} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-text-primary">
                Google Drive
              </p>
              <p className="truncate text-[12px] text-text-muted">
                {account.googleEmail}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isHealthy
                  ? "bg-success-500/15 text-success-500"
                  : "bg-warning-500/15 text-warning-500"
              }`}
            >
              {isHealthy ? "Connected" : "Reconnect"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
              <Shield className="size-2.5" aria-hidden />
              {isManagedOnly ? "Folder only" : "Full Drive"}
            </span>
          </div>
        </div>

        {isHealthy && storage ? (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] text-text-secondary">
                <span className="font-semibold text-text-primary">
                  {formatBytes(storage.usageBytes)}
                </span>{" "}
                of {formatBytes(storage.limitBytes)}
              </p>
              <p className="text-[12px] font-semibold text-text-muted">
                {percent}%
              </p>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-surface-strong"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full ${bar}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[12px] text-text-muted">
              {formatBytes(storage.freeBytes)} free · connected{" "}
              {new Date(account.createdAt).toLocaleDateString()}
            </p>
          </div>
        ) : (
          <p className="text-[13px] text-text-secondary">
            {isHealthy
              ? "Storage will appear after the next refresh."
              : "This Drive needs to be reconnected before SangamDrive can sync it."}
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
          <Link
            href={`/files?account=${account.id}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-500 px-4 text-[13px] font-semibold text-on-primary transition-colors hover:bg-primary-600 sm:flex-none"
          >
            <FolderOpen className="size-3.5" aria-hidden />
            Open files
          </Link>
          {!isHealthy ? (
            <ConnectAccountButton
              label="Reconnect"
              forceAccessMode={account.accessMode}
              className="sm:w-auto"
            />
          ) : null}
          {isHealthy && isManagedOnly ? (
            <ConnectAccountButton
              label="Upgrade to full"
              variant="secondary"
              forceAccessMode="full"
              className="sm:w-auto"
            />
          ) : null}
          <Button
            type="button"
            variant="secondary"
            className="h-10 gap-1.5 rounded-xl"
            disabled={pending}
            onClick={() => setConfirmOpen(true)}
          >
            <Unplug className="size-3.5" aria-hidden />
            Disconnect
          </Button>
        </div>

        {error ? (
          <p className="text-[13px] text-error-500" role="alert">
            {error}
          </p>
        ) : null}
      </article>

      <ConfirmDialog
        open={confirmOpen}
        title={`Disconnect ${account.googleEmail}?`}
        description="Your files stay in Google Drive. SangamDrive only stops managing this account."
        confirmLabel="Disconnect"
        cancelLabel="Cancel"
        destructive
        busy={pending}
        onConfirm={confirmDisconnect}
        onCancel={closeConfirm}
      />
    </>
  );
}
