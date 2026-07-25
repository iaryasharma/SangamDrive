export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";
/** @deprecated Use DRIVE_SCOPE */
export const DRIVE_FILE_SCOPE = DRIVE_SCOPE;
export const DRIVE_ROOT_FOLDER_NAME = "SangamDrive";
export const TOKEN_EXPIRY_BUFFER_MS = 60_000;
export const GOOGLE_API_MAX_RETRIES = 3;
export const GOOGLE_API_RETRY_BASE_MS = 400;

/** Default 5 GiB — override with MAX_UPLOAD_BYTES. */
export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024;

export function getMaxUploadBytes(): number {
  const raw = process.env.MAX_UPLOAD_BYTES;
  if (!raw) return DEFAULT_MAX_UPLOAD_BYTES;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_UPLOAD_BYTES;
}

export const UPLOAD_RATE_LIMIT = { limit: 30, windowMs: 60_000 } as const;
