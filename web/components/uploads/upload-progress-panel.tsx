"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, UploadCloud, X, XCircle } from "lucide-react";
import { useUploadQueue } from "@/components/uploads/upload-queue";
import { formatBytes } from "@/lib/format";

function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  if (seconds < 1) return "<1s";
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

function formatElapsed(startedAt: number | null, finishedAt: number | null) {
  if (!startedAt) return "—";
  const end = finishedAt ?? Date.now();
  return formatDuration(Math.max(0, Math.round((end - startedAt) / 1000)));
}

export function UploadProgressPanel() {
  const { items, activeCount, cancel, dismiss, clearFinished } = useUploadQueue();
  const [, setTick] = useState(0);

  useEffect(() => {
    if (activeCount === 0) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeCount]);

  if (items.length === 0) return null;

  const finishedCount = items.filter(
    (i) =>
      i.status === "done" || i.status === "error" || i.status === "cancelled",
  ).length;

  return (
    <div
      className="fixed right-4 bottom-4 z-50 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-xl border border-border bg-surface-card shadow-[0_12px_40px_rgba(20,16,12,0.16)]"
      role="region"
      aria-label="Upload progress"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <UploadCloud className="size-4 shrink-0 text-primary-600" aria-hidden />
          <p className="truncate text-[13px] font-semibold text-text-primary">
            {activeCount > 0
              ? `Uploading ${activeCount} file${activeCount === 1 ? "" : "s"}`
              : "Uploads"}
          </p>
        </div>
        {finishedCount > 0 ? (
          <button
            type="button"
            className="text-[12px] font-medium text-text-muted hover:text-text-primary"
            onClick={clearFinished}
          >
            Clear done
          </button>
        ) : null}
      </div>

      <ul className="max-h-72 overflow-y-auto">
        {items.slice(0, 8).map((item) => (
          <li
            key={item.id}
            className="border-b border-border px-3 py-3 last:border-b-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-text-primary">
                  {item.name}
                </p>
                <p className="mt-0.5 text-[11px] text-text-muted">
                  {formatBytes(String(item.sizeBytes))}
                  {item.status === "uploading"
                    ? ` · ${item.progress}% · ETA ${formatDuration(item.etaSeconds)} · elapsed ${formatElapsed(item.startedAt, null)}`
                    : null}
                  {item.status === "done"
                    ? ` · done in ${formatElapsed(item.startedAt, item.finishedAt)}`
                    : null}
                  {item.status === "queued" ? " · waiting…" : null}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {item.status === "uploading" || item.status === "queued" ? (
                  <button
                    type="button"
                    className="rounded p-1 text-text-muted hover:bg-surface hover:text-text-primary"
                    aria-label={`Cancel ${item.name}`}
                    onClick={() => cancel(item.id)}
                  >
                    <X className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="rounded p-1 text-text-muted hover:bg-surface hover:text-text-primary"
                    aria-label={`Dismiss ${item.name}`}
                    onClick={() => dismiss(item.id)}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
                {item.status === "uploading" ? (
                  <Loader2
                    className="size-3.5 animate-spin text-primary-600"
                    aria-hidden
                  />
                ) : null}
                {item.status === "done" ? (
                  <CheckCircle2 className="size-3.5 text-success-500" aria-hidden />
                ) : null}
                {item.status === "error" || item.status === "cancelled" ? (
                  <XCircle className="size-3.5 text-error-500" aria-hidden />
                ) : null}
              </div>
            </div>

            {item.status === "uploading" || item.status === "queued" ? (
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={item.progress}
              >
                <div
                  className="h-full rounded-full bg-primary-500 transition-[width] duration-150"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            ) : null}

            {item.error ? (
              <p className="mt-1.5 text-[11px] leading-[1.4] text-error-500">
                {item.error}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
