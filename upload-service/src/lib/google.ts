import { google } from "googleapis";
import { Readable } from "node:stream";
import {
  DRIVE_ROOT_FOLDER_NAME,
  GOOGLE_API_MAX_RETRIES,
  GOOGLE_API_RETRY_BASE_MS,
  TOKEN_EXPIRY_BUFFER_MS,
} from "./constants.js";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

export function getGoogleOAuthClient() {
  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
  );
}

export type TokenBundle = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

export async function ensureFreshAccessToken(bundle: TokenBundle): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  didRefresh: boolean;
}> {
  const needsRefresh =
    bundle.expiresAt.getTime() - Date.now() <= TOKEN_EXPIRY_BUFFER_MS;

  if (!needsRefresh) {
    return { ...bundle, didRefresh: false };
  }

  const client = getGoogleOAuthClient();
  client.setCredentials({
    access_token: bundle.accessToken,
    refresh_token: bundle.refreshToken,
  });

  const { credentials } = await client.refreshAccessToken();
  if (!credentials.access_token) {
    throw new Error("Failed to refresh Google access token");
  }

  return {
    accessToken: credentials.access_token,
    refreshToken: credentials.refresh_token ?? bundle.refreshToken,
    expiresAt: credentials.expiry_date
      ? new Date(credentials.expiry_date)
      : new Date(Date.now() + 3600_000),
    didRefresh: true,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientGoogleError(error: unknown): boolean {
  const status =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "number"
      ? (error as { code: number }).code
      : null;
  return status === 429 || (status !== null && status >= 500);
}

export function isRevokedOrUnauthorized(error: unknown): boolean {
  if (isDriveQuotaExceeded(error)) return false;
  const status =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "number"
      ? (error as { code: number }).code
      : null;
  return status === 401 || status === 403;
}

function googleErrorBlob(error: unknown): string {
  if (typeof error !== "object" || error === null) return "";
  try {
    return JSON.stringify(error).toLowerCase();
  } catch {
    return String((error as { message?: string }).message ?? "").toLowerCase();
  }
}

export function isDriveQuotaExceeded(error: unknown): boolean {
  const blob = googleErrorBlob(error);
  return (
    blob.includes("storagequotaexceeded") ||
    blob.includes("quotaexceeded") ||
    blob.includes("storage quota")
  );
}

export function isDriveRateLimited(error: unknown): boolean {
  const status =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "number"
      ? (error as { code: number }).code
      : null;
  if (status === 429) return true;
  const blob = googleErrorBlob(error);
  return (
    blob.includes("ratelimitexceeded") ||
    blob.includes("userratelimitexceeded")
  );
}

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < GOOGLE_API_MAX_RETRIES; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientGoogleError(error) || attempt === GOOGLE_API_MAX_RETRIES - 1) {
        throw error;
      }
      await sleep(GOOGLE_API_RETRY_BASE_MS * 2 ** attempt);
    }
  }
  throw lastError;
}

function escapeDriveQueryValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export async function ensureSangamDriveRootFolder(
  accessToken: string,
): Promise<string> {
  const client = getGoogleOAuthClient();
  client.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth: client });
  const folderName = DRIVE_ROOT_FOLDER_NAME;
  const queryName = escapeDriveQueryValue(folderName);

  const existing = await withRetry(() =>
    drive.files.list({
      q: `name = '${queryName}' and mimeType = 'application/vnd.google-apps.folder' and 'root' in parents and trashed = false`,
      spaces: "drive",
      fields: "files(id,name)",
      pageSize: 1,
    }),
  );

  const existingId = existing.data.files?.[0]?.id;
  if (existingId) return existingId;

  const created = await withRetry(() =>
    drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
        parents: ["root"],
      },
      fields: "id",
    }),
  );

  if (!created.data.id) {
    throw new Error("Failed to create SangamDrive root folder on Google Drive.");
  }
  return created.data.id;
}

export type UploadedDriveFile = {
  googleFileId: string;
  name: string;
  mimeType: string;
  sizeBytes: bigint;
  webViewLink: string | null;
};

export async function uploadStreamToDrive(params: {
  accessToken: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  body: Readable;
  parentFolderId: string;
}): Promise<UploadedDriveFile> {
  const client = getGoogleOAuthClient();
  client.setCredentials({ access_token: params.accessToken });
  const drive = google.drive({ version: "v3", auth: client });

  const response = await withRetry(() =>
    drive.files.create({
      requestBody: {
        name: params.fileName,
        parents: [params.parentFolderId],
      },
      media: {
        mimeType: params.mimeType,
        body: params.body,
      },
      fields: "id,name,mimeType,size,webViewLink",
      supportsAllDrives: true,
    }),
  );

  const data = response.data;
  if (!data.id) {
    throw new Error("Google Drive did not return a file id");
  }

  return {
    googleFileId: data.id,
    name: data.name ?? params.fileName,
    mimeType: data.mimeType ?? params.mimeType,
    sizeBytes: BigInt(data.size ?? params.sizeBytes),
    webViewLink: data.webViewLink ?? null,
  };
}

export async function deleteDriveFile(
  accessToken: string,
  googleFileId: string,
): Promise<void> {
  const client = getGoogleOAuthClient();
  client.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth: client });
  await withRetry(() =>
    drive.files.delete({
      fileId: googleFileId,
      supportsAllDrives: true,
    }),
  );
}
