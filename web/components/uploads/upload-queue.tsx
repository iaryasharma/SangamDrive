"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_MAX_UPLOAD_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";

export type UploadItemStatus =
  | "queued"
  | "uploading"
  | "done"
  | "error"
  | "cancelled";

export type UploadItem = {
  id: string;
  name: string;
  sizeBytes: number;
  status: UploadItemStatus;
  progress: number;
  loadedBytes: number;
  startedAt: number | null;
  finishedAt: number | null;
  error: string | null;
  /** Estimated seconds remaining (null when unknown). */
  etaSeconds: number | null;
};

type EnqueueArgs = {
  file: File;
  connectedAccountId: string;
};

type UploadQueueContextValue = {
  items: UploadItem[];
  activeCount: number;
  enqueue: (args: EnqueueArgs) => void;
  enqueueMany: (args: EnqueueArgs[]) => void;
  cancel: (id: string) => void;
  dismiss: (id: string) => void;
  clearFinished: () => void;
  maxUploadBytes: number;
};

const UploadQueueContext = createContext<UploadQueueContextValue | null>(null);

function getUploadServiceUrl(): string {
  const url = process.env.NEXT_PUBLIC_UPLOAD_SERVICE_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_UPLOAD_SERVICE_URL is not set");
  }
  return url.replace(/\/$/, "");
}

function getClientMaxUploadBytes(): number {
  const raw = process.env.NEXT_PUBLIC_MAX_UPLOAD_BYTES;
  if (!raw) return DEFAULT_MAX_UPLOAD_BYTES;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_UPLOAD_BYTES;
}

function newId() {
  return `up_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function UploadQueueProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<UploadItem[]>([]);
  const xhrById = useRef(new Map<string, XMLHttpRequest>());
  const startedAtById = useRef(new Map<string, number>());
  const maxUploadBytes = getClientMaxUploadBytes();
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const patchItem = useCallback((id: string, patch: Partial<UploadItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      router.refresh();
    }, 600);
  }, [router]);

  const startUpload = useCallback(
    async (id: string, file: File, connectedAccountId: string) => {
      const startedAt = Date.now();
      startedAtById.current.set(id, startedAt);
      patchItem(id, {
        status: "uploading",
        startedAt,
        progress: 0,
        loadedBytes: 0,
        etaSeconds: null,
        error: null,
      });

      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          patchItem(id, {
            status: "error",
            finishedAt: Date.now(),
            error: "Your session expired. Please log in again.",
          });
          return;
        }

        const form = new FormData();
        form.append("file", file, file.name);

        const uploadUrl = `${getUploadServiceUrl()}/upload?connectedAccountId=${encodeURIComponent(connectedAccountId)}`;

        await new Promise<void>((resolve) => {
          const xhr = new XMLHttpRequest();
          xhrById.current.set(id, xhr);

          xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable) return;
            const progress = Math.min(
              100,
              Math.round((event.loaded / event.total) * 100),
            );
            const start = startedAtById.current.get(id) ?? startedAt;
            const elapsedSec = Math.max(0.001, (Date.now() - start) / 1000);
            const rate = event.loaded / elapsedSec;
            const remaining = Math.max(0, event.total - event.loaded);
            const etaSeconds = rate > 0 ? Math.ceil(remaining / rate) : null;

            patchItem(id, {
              progress,
              loadedBytes: event.loaded,
              etaSeconds,
            });
          };

          xhr.onerror = () => {
            xhrById.current.delete(id);
            startedAtById.current.delete(id);
            patchItem(id, {
              status: "error",
              finishedAt: Date.now(),
              error: "Network error during upload.",
            });
            resolve();
          };

          xhr.onabort = () => {
            xhrById.current.delete(id);
            startedAtById.current.delete(id);
            patchItem(id, {
              status: "cancelled",
              finishedAt: Date.now(),
              error: "Upload cancelled.",
            });
            resolve();
          };

          xhr.onload = () => {
            xhrById.current.delete(id);
            startedAtById.current.delete(id);
            let message = "Upload failed.";
            try {
              const body = JSON.parse(xhr.responseText) as {
                error?: { message?: string };
              };
              if (body.error?.message) message = body.error.message;
            } catch {
              // ignore parse errors
            }

            if (xhr.status >= 200 && xhr.status < 300) {
              patchItem(id, {
                status: "done",
                progress: 100,
                loadedBytes: file.size,
                finishedAt: Date.now(),
                etaSeconds: 0,
                error: null,
              });
              scheduleRefresh();
            } else {
              patchItem(id, {
                status: "error",
                finishedAt: Date.now(),
                error: message,
              });
            }
            resolve();
          };

          xhr.open("POST", uploadUrl);
          xhr.setRequestHeader(
            "Authorization",
            `Bearer ${session.access_token}`,
          );
          xhr.send(form);
        });
      } catch (error) {
        startedAtById.current.delete(id);
        patchItem(id, {
          status: "error",
          finishedAt: Date.now(),
          error:
            error instanceof Error ? error.message : "Could not start upload.",
        });
      }
    },
    [patchItem, scheduleRefresh],
  );

  const enqueueMany = useCallback(
    (batch: EnqueueArgs[]) => {
      for (const { file, connectedAccountId } of batch) {
        const id = newId();
        if (file.size > maxUploadBytes) {
          setItems((prev) => [
            {
              id,
              name: file.name,
              sizeBytes: file.size,
              status: "error",
              progress: 0,
              loadedBytes: 0,
              startedAt: null,
              finishedAt: Date.now(),
              error: `File exceeds max size (${formatBytes(String(maxUploadBytes))}).`,
              etaSeconds: null,
            },
            ...prev,
          ]);
          continue;
        }

        setItems((prev) => [
          {
            id,
            name: file.name,
            sizeBytes: file.size,
            status: "queued",
            progress: 0,
            loadedBytes: 0,
            startedAt: null,
            finishedAt: null,
            error: null,
            etaSeconds: null,
          },
          ...prev,
        ]);

        // Fire-and-forget so the UI stays interactive (Drive-like background upload).
        void startUpload(id, file, connectedAccountId);
      }
    },
    [maxUploadBytes, startUpload],
  );

  const enqueue = useCallback(
    (args: EnqueueArgs) => enqueueMany([args]),
    [enqueueMany],
  );

  const cancel = useCallback((id: string) => {
    const xhr = xhrById.current.get(id);
    if (xhr) xhr.abort();
    else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id && (item.status === "queued" || item.status === "uploading")
            ? {
                ...item,
                status: "cancelled",
                finishedAt: Date.now(),
                error: "Upload cancelled.",
              }
            : item,
        ),
      );
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearFinished = useCallback(() => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          item.status === "queued" || item.status === "uploading",
      ),
    );
  }, []);

  const activeCount = useMemo(
    () =>
      items.filter(
        (i) => i.status === "queued" || i.status === "uploading",
      ).length,
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      activeCount,
      enqueue,
      enqueueMany,
      cancel,
      dismiss,
      clearFinished,
      maxUploadBytes,
    }),
    [
      items,
      activeCount,
      enqueue,
      enqueueMany,
      cancel,
      dismiss,
      clearFinished,
      maxUploadBytes,
    ],
  );

  return (
    <UploadQueueContext.Provider value={value}>
      {children}
    </UploadQueueContext.Provider>
  );
}

export function useUploadQueue() {
  const ctx = useContext(UploadQueueContext);
  if (!ctx) {
    throw new Error("useUploadQueue must be used within UploadQueueProvider");
  }
  return ctx;
}
