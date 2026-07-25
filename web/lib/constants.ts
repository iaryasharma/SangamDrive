/**
 * Google OAuth scopes for Drive connect.
 * - `drive.file`: app-created / SangamDrive-folder files only (easier Google verification)
 * - `drive`: full My Drive + Shared metadata (sensitive scope; verification for public apps)
 */
export const DRIVE_FILE_SCOPE =
  "https://www.googleapis.com/auth/drive.file";
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";

export type DriveAccessMode = "managed" | "full";

export function driveScopeForAccessMode(mode: DriveAccessMode): string {
  return mode === "full" ? DRIVE_SCOPE : DRIVE_FILE_SCOPE;
}

/** Google Drive folder name that holds gateway uploads. */
export const DRIVE_ROOT_FOLDER_NAME = "SangamDrive";

export const OAUTH_STATE_COOKIE = "sd_drive_oauth_state";

/** Refresh access token this many ms before expiry. */
export const TOKEN_EXPIRY_BUFFER_MS = 60_000;

export const GOOGLE_API_MAX_RETRIES = 3;
export const GOOGLE_API_RETRY_BASE_MS = 400;

/** Default page size for GET /api/files. */
export const FILES_PAGE_SIZE = 50;

/** Soft cache for storage summary (manual refresh bypasses). */
export const STORAGE_SUMMARY_CACHE_MS = 60_000;

/** Hard cap on files+folders synced per account (OOM / timeout guard). */
export const SYNC_MAX_FILES_PER_ACCOUNT = 50_000;

/** Drive list page size during sync. */
export const SYNC_PAGE_SIZE = 200;

/**
 * Max upload bytes (client + upload-service should match).
 * Override with NEXT_PUBLIC_MAX_UPLOAD_BYTES / MAX_UPLOAD_BYTES.
 */
export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024;

export function getMaxUploadBytes(): number {
  const raw =
    process.env.NEXT_PUBLIC_MAX_UPLOAD_BYTES ?? process.env.MAX_UPLOAD_BYTES;
  if (!raw) return DEFAULT_MAX_UPLOAD_BYTES;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_UPLOAD_BYTES;
}

/** Rate limits (per user / IP key). */
export const RATE_LIMITS = {
  sync: { limit: 6, windowMs: 60_000 },
  connect: { limit: 10, windowMs: 60_000 },
  upload: { limit: 30, windowMs: 60_000 },
} as const;
