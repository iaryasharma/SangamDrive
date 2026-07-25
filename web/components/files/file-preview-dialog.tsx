"use client";

import { useEffect, useId, useState } from "react";
import { ExternalLink, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileMimeIcon } from "@/components/files/file-mime-icon";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicFile } from "@/features/files/service";
import { formatBytes } from "@/lib/format";

type FilePreviewDialogProps = {
  file: PublicFile;
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onOpenInDrive: () => void;
  onDelete: () => void;
};

function isGoogleWorkspace(mimeType: string) {
  return mimeType.startsWith("application/vnd.google-apps.");
}

export function FilePreviewDialog({
  file,
  open,
  busy,
  onClose,
  onOpenInDrive,
  onDelete,
}: FilePreviewDialogProps) {
  const titleId = useId();
  const [loading, setLoading] = useState(true);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [imageSrc, setImageSrc] = useState(`/api/files/${file.id}/content`);
  const [embedUrl, setEmbedUrl] = useState(
    `https://drive.google.com/file/d/${file.googleFileId}/preview`,
  );

  const isImage = file.mimeType.startsWith("image/");
  const isVideo = file.mimeType.startsWith("video/");
  const isAudio = file.mimeType.startsWith("audio/");
  const isPdf = file.mimeType === "application/pdf";
  const useNativeMedia = isImage || isVideo || isAudio || isPdf;
  const contentSrc = `/api/files/${file.id}/content`;
  const thumbSrc = `/api/files/${file.id}/thumbnail?size=1600`;

  // Reset preview state whenever a different file is opened. Adjusting state
  // during render (keyed on file id + open) avoids a setState-in-effect pass.
  const resetKey = `${file.id}|${open}`;
  const [trackedKey, setTrackedKey] = useState(resetKey);
  if (trackedKey !== resetKey) {
    setTrackedKey(resetKey);
    if (open) {
      setLoading(true);
      setMediaFailed(false);
      setImageSrc(`/api/files/${file.id}/content`);
      setEmbedUrl(
        `https://drive.google.com/file/d/${file.googleFileId}/preview`,
      );
    }
  }

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/files/${file.id}`);
        const body = (await response.json()) as { embedUrl?: string };
        if (!cancelled && response.ok && body.embedUrl) {
          setEmbedUrl(body.embedUrl);
        }
      } finally {
        if (!cancelled && !useNativeMedia) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file.id, open, useNativeMedia]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55"
        aria-label="Close preview"
        onClick={onClose}
      />
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-surface-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="truncate text-[16px] font-semibold text-text-primary"
            >
              {file.name}
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-text-muted">
              {formatBytes(file.sizeBytes)} · {file.googleEmail}
              {isVideo
                ? " · Video"
                : isImage
                  ? " · Image"
                  : isAudio
                    ? " · Audio"
                    : ""}
            </p>
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-text-muted hover:bg-surface hover:text-text-primary"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="relative flex min-h-[280px] flex-1 items-center justify-center bg-[#1b1b1b] sm:min-h-[420px]">
          {loading ? <Skeleton className="absolute inset-6 rounded-lg" /> : null}

          {useNativeMedia && !mediaFailed ? (
            isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={imageSrc}
                src={imageSrc}
                alt={file.name}
                className="max-h-[60vh] max-w-full object-contain"
                onLoad={() => setLoading(false)}
                onError={() => {
                  if (imageSrc !== thumbSrc) {
                    setImageSrc(thumbSrc);
                    return;
                  }
                  setMediaFailed(true);
                  setLoading(false);
                }}
              />
            ) : isVideo ? (
              <video
                key={contentSrc}
                src={contentSrc}
                controls
                playsInline
                className="max-h-[60vh] w-full bg-black"
                onLoadedData={() => setLoading(false)}
                onError={() => {
                  setMediaFailed(true);
                  setLoading(false);
                }}
              >
                <track kind="captions" />
              </video>
            ) : isAudio ? (
              <div className="flex w-full max-w-lg flex-col items-center gap-4 px-6">
                <FileMimeIcon
                  mimeType={file.mimeType}
                  className="size-16 text-white/70"
                />
                <audio
                  key={contentSrc}
                  src={contentSrc}
                  controls
                  className="w-full"
                  onLoadedData={() => setLoading(false)}
                  onError={() => {
                    setMediaFailed(true);
                    setLoading(false);
                  }}
                />
              </div>
            ) : (
              <iframe
                title={`Preview ${file.name}`}
                src={contentSrc}
                className="h-[55vh] w-full border-0 bg-white sm:h-[60vh]"
                onLoad={() => setLoading(false)}
                onError={() => {
                  setMediaFailed(true);
                  setLoading(false);
                }}
              />
            )
          ) : !mediaFailed || isGoogleWorkspace(file.mimeType) ? (
            <iframe
              key={embedUrl}
              title={`Preview ${file.name}`}
              src={embedUrl}
              className="h-[55vh] w-full border-0 sm:h-[60vh]"
              allow="autoplay; encrypted-media; fullscreen"
              onLoad={() => setLoading(false)}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 px-6 text-center text-white/80">
              <FileMimeIcon
                mimeType={file.mimeType}
                className="size-16 text-white/70"
              />
              <p className="text-[14px]">
                In-app preview isn&apos;t available for this file.
              </p>
              <Button type="button" variant="secondary" onClick={onOpenInDrive}>
                Open in Google Drive
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="ghost"
            className="gap-2 text-error-500 hover:bg-error-500/10"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="gap-2"
            disabled={busy}
            onClick={onOpenInDrive}
          >
            <ExternalLink className="size-4" aria-hidden />
            Open in Drive
          </Button>
        </div>
      </div>
    </div>
  );
}
