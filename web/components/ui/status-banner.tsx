import { AlertCircle, HardDrive, WifiOff } from "lucide-react";
import {
  classifyApiError,
  type ApiErrorKind,
} from "@/lib/api-errors";

export type { ApiErrorKind };
export { classifyApiError };

const COPY: Record<
  ApiErrorKind,
  { title: string; body: string; tone: "error" | "warning" }
> = {
  drive_quota_exceeded: {
    title: "Drive is out of space",
    body: "This Google account has no free storage. Free space in Drive, or upload to a different connected account.",
    tone: "warning",
  },
  drive_rate_limited: {
    title: "Google is rate-limiting requests",
    body: "Too many Drive API calls just now. Wait a minute and try again.",
    tone: "warning",
  },
  network_error: {
    title: "Network problem",
    body: "Could not reach SangamDrive or Google. Check your connection and try again.",
    tone: "error",
  },
  reconnect_required: {
    title: "Reconnect Google Drive",
    body: "This account’s Drive access expired or was revoked. Reconnect it under Accounts.",
    tone: "warning",
  },
  generic: {
    title: "Something went wrong",
    body: "Please try again in a moment.",
    tone: "error",
  },
};

type StatusBannerProps = {
  kind: ApiErrorKind;
  message?: string | null;
  className?: string;
};

export function StatusBanner({ kind, message, className = "" }: StatusBannerProps) {
  const copy = COPY[kind];
  const Icon =
    kind === "network_error"
      ? WifiOff
      : kind === "drive_quota_exceeded"
        ? HardDrive
        : AlertCircle;
  const toneClass =
    copy.tone === "warning"
      ? "border-warning-500/30 bg-warning-500/10 text-text-secondary"
      : "border-error-500/30 bg-error-500/10 text-error-500";

  return (
    <div
      className={`flex gap-3 rounded-md border px-3 py-2.5 ${toneClass} ${className}`}
      role="alert"
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="text-[14px] font-semibold text-text-primary">{copy.title}</p>
        <p className="mt-0.5 text-[13px] leading-5">
          {message && kind === "generic" ? message : copy.body}
        </p>
      </div>
    </div>
  );
}
