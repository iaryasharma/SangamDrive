import {
  DRIVE_ROOT_FOLDER_NAME,
  GOOGLE_API_MAX_RETRIES,
  GOOGLE_API_RETRY_BASE_MS,
} from "@/lib/constants";
import { isAllowedGoogleMediaUrl } from "@/lib/google/media-url";
import { createAuthedDriveClient } from "@/lib/google/oauth";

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
      : typeof error === "object" &&
          error !== null &&
          "response" in error &&
          typeof (error as { response?: { status?: number } }).response
            ?.status === "number"
        ? (error as { response: { status: number } }).response.status
        : null;

  return status === 429 || (status !== null && status >= 500);
}

function googleErrorStatus(error: unknown): number | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "number"
  ) {
    return (error as { code: number }).code;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { status?: number } }).response?.status ===
      "number"
  ) {
    return (error as { response: { status: number } }).response.status;
  }
  return null;
}

function googleErrorReasons(error: unknown): string[] {
  const reasons: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && value) reasons.push(value);
  };

  if (typeof error === "object" && error !== null) {
    const err = error as {
      errors?: Array<{ reason?: string }>;
      response?: {
        data?: {
          error?: {
            errors?: Array<{ reason?: string }>;
            message?: string;
          };
        };
      };
      message?: string;
    };
    for (const item of err.errors ?? []) push(item.reason);
    for (const item of err.response?.data?.error?.errors ?? []) {
      push(item.reason);
    }
    push(err.response?.data?.error?.message);
    push(err.message);
  }
  return reasons;
}

export function isDriveQuotaExceeded(error: unknown): boolean {
  const blob = googleErrorReasons(error).join(" ").toLowerCase();
  return (
    blob.includes("storagequotaexceeded") ||
    blob.includes("quotaexceeded") ||
    blob.includes("storage quota")
  );
}

export function isDriveRateLimited(error: unknown): boolean {
  const status = googleErrorStatus(error);
  if (status === 429) return true;
  const blob = googleErrorReasons(error).join(" ").toLowerCase();
  return (
    blob.includes("ratelimitexceeded") ||
    blob.includes("userratelimitexceeded")
  );
}

export function isRevokedOrUnauthorized(error: unknown): boolean {
  if (isDriveQuotaExceeded(error)) return false;
  const status = googleErrorStatus(error);
  return status === 401 || status === 403;
}

async function withGoogleRetry<T>(operation: () => Promise<T>): Promise<T> {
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

export async function deleteDriveFile(
  accessToken: string,
  googleFileId: string,
): Promise<void> {
  const drive = createAuthedDriveClient(accessToken);
  await withGoogleRetry(() =>
    drive.files.delete({
      fileId: googleFileId,
      supportsAllDrives: true,
    }),
  );
}

export async function getDriveFileWebViewLink(
  accessToken: string,
  googleFileId: string,
): Promise<string | null> {
  const meta = await getDriveFilePreviewMeta(accessToken, googleFileId);
  return meta.webViewLink;
}

export async function getDriveFilePreviewMeta(
  accessToken: string,
  googleFileId: string,
): Promise<{ webViewLink: string | null; thumbnailUrl: string | null }> {
  const drive = createAuthedDriveClient(accessToken);
  const { data } = await withGoogleRetry(() =>
    drive.files.get({
      fileId: googleFileId,
      fields: "id,webViewLink,thumbnailLink",
      supportsAllDrives: true,
    }),
  );
  return {
    webViewLink: data.webViewLink ?? null,
    thumbnailUrl: data.thumbnailLink ?? null,
  };
}

export type DriveStorageQuota = {
  limitBytes: bigint | null;
  usageBytes: bigint;
};

export async function getDriveStorageQuota(
  accessToken: string,
): Promise<DriveStorageQuota> {
  const drive = createAuthedDriveClient(accessToken);
  const { data } = await withGoogleRetry(() =>
    drive.about.get({
      fields: "storageQuota(limit,usage)",
    }),
  );

  const usage = data.storageQuota?.usage
    ? BigInt(data.storageQuota.usage)
    : BigInt(0);
  const limit = data.storageQuota?.limit
    ? BigInt(data.storageQuota.limit)
    : null;

  return { limitBytes: limit, usageBytes: usage };
}

function escapeDriveQueryValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/**
 * Finds or creates the root `SangamDrive` folder in My Drive.
 */
export async function ensureSangamDriveRootFolder(
  accessToken: string,
): Promise<string> {
  const drive = createAuthedDriveClient(accessToken);
  const folderName = DRIVE_ROOT_FOLDER_NAME;
  const queryName = escapeDriveQueryValue(folderName);

  const existing = await withGoogleRetry(() =>
    drive.files.list({
      q: `name = '${queryName}' and mimeType = 'application/vnd.google-apps.folder' and 'root' in parents and trashed = false`,
      spaces: "drive",
      fields: "files(id,name)",
      pageSize: 1,
    }),
  );

  const existingId = existing.data.files?.[0]?.id;
  if (existingId) return existingId;

  const created = await withGoogleRetry(() =>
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

export type DriveListedFile = {
  googleFileId: string;
  name: string;
  mimeType: string;
  sizeBytes: bigint;
  webViewLink: string | null;
  thumbnailUrl: string | null;
  googleParentId: string;
  isFolder: boolean;
  ownedByMe: boolean;
  createdAt: Date | null;
};

const FOLDER_MIME = "application/vnd.google-apps.folder";

function mapDriveFile(
  file: {
    id?: string | null;
    name?: string | null;
    mimeType?: string | null;
    size?: string | null;
    webViewLink?: string | null;
    thumbnailLink?: string | null;
    parents?: string[] | null;
    ownedByMe?: boolean | null;
    sharedWithMeTime?: string | null;
    createdTime?: string | null;
  },
  rootFolderId: string,
): DriveListedFile | null {
  if (!file.id || !file.name) return null;
  const isFolder = file.mimeType === FOLDER_MIME;
  // Prefer Drive's ownedByMe; sharedWithMeTime implies the item was shared to us.
  const isOwned =
    typeof file.ownedByMe === "boolean"
      ? file.ownedByMe
      : !file.sharedWithMeTime;

  const hasParents = Boolean(file.parents && file.parents.length > 0);
  const rawParent = file.parents?.[0];

  let googleParentId: string;
  if (!isOwned && !hasParents) {
    // Top-level Shared with me (not added under My Drive).
    googleParentId = "shared";
  } else if (!rawParent || rawParent === rootFolderId || rawParent === "root") {
    googleParentId = "root";
  } else {
    googleParentId = rawParent;
  }

  return {
    googleFileId: file.id,
    name: file.name,
    mimeType: file.mimeType ?? "application/octet-stream",
    sizeBytes: file.size ? BigInt(file.size) : BigInt(0),
    webViewLink: file.webViewLink ?? null,
    thumbnailUrl: file.thumbnailLink ?? null,
    googleParentId,
    isFolder,
    ownedByMe: isOwned,
    createdAt: file.createdTime ? new Date(file.createdTime) : null,
  };
}

async function resolveMyDriveRootId(accessToken: string): Promise<string> {
  const drive = createAuthedDriveClient(accessToken);
  const { data } = await withGoogleRetry(() =>
    drive.files.get({
      fileId: "root",
      fields: "id",
    }),
  );
  return data.id ?? "root";
}

/**
 * Lists all non-trashed files and folders in My Drive (paginated into memory).
 * Prefer {@link iterateMyDriveFilePages} for sync to avoid OOM on huge Drives.
 */
export async function listAllMyDriveFiles(
  accessToken: string,
): Promise<DriveListedFile[]> {
  const results: DriveListedFile[] = [];
  for await (const page of iterateMyDriveFilePages(accessToken)) {
    results.push(...page);
  }
  return results;
}

/**
 * Yields Drive list pages so callers can upsert incrementally.
 */
export async function* iterateMyDriveFilePages(
  accessToken: string,
  pageSize = 200,
): AsyncGenerator<DriveListedFile[], void, unknown> {
  const drive = createAuthedDriveClient(accessToken);
  const rootFolderId = await resolveMyDriveRootId(accessToken);
  let pageToken: string | undefined;
  const size = Math.min(Math.max(pageSize, 1), 1000);

  do {
    const { data } = await withGoogleRetry(() =>
      drive.files.list({
        pageSize: size,
        pageToken,
        q: "trashed = false",
        fields:
          "nextPageToken, files(id, name, mimeType, size, webViewLink, thumbnailLink, parents, ownedByMe, sharedWithMeTime, createdTime)",
        spaces: "drive",
        corpora: "user",
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      }),
    );

    const page: DriveListedFile[] = [];
    for (const file of data.files ?? []) {
      const mapped = mapDriveFile(file, rootFolderId);
      if (mapped) page.push(mapped);
    }
    yield page;

    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);
}

/**
 * Lists non-trashed children of a folder (files + folders).
 */
export async function listSangamDriveFolderFiles(
  accessToken: string,
  rootFolderId: string,
): Promise<DriveListedFile[]> {
  const results: DriveListedFile[] = [];
  for await (const page of iterateManagedDriveFolderPages(
    accessToken,
    rootFolderId,
    { recursive: false },
  )) {
    results.push(...page);
  }
  return results;
}

/**
 * Walks the SangamDrive app folder (and nested folders when recursive).
 * Yields pages so sync can upsert without holding the whole tree in RAM.
 */
export async function* iterateManagedDriveFolderPages(
  accessToken: string,
  managedRootFolderId: string,
  options?: { recursive?: boolean; pageSize?: number },
): AsyncGenerator<DriveListedFile[], void, unknown> {
  const recursive = options?.recursive ?? true;
  const pageSize = Math.min(Math.max(options?.pageSize ?? 200, 1), 1000);
  const drive = createAuthedDriveClient(accessToken);
  const myDriveRootId = await resolveMyDriveRootId(accessToken);

  const queue: string[] = [managedRootFolderId];
  const seenFolders = new Set<string>();

  while (queue.length > 0) {
    const folderId = queue.shift()!;
    if (seenFolders.has(folderId)) continue;
    seenFolders.add(folderId);

    let pageToken: string | undefined;
    do {
      const parentId = folderId;
      const { data } = await withGoogleRetry(() =>
        drive.files.list({
          pageSize,
          pageToken,
          q: `'${parentId}' in parents and trashed = false`,
          fields:
            "nextPageToken, files(id, name, mimeType, size, webViewLink, thumbnailLink, parents, ownedByMe, sharedWithMeTime, createdTime)",
          spaces: "drive",
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        }),
      );

      const page: DriveListedFile[] = [];
      for (const file of data.files ?? []) {
        const mapped = mapDriveFile(file, myDriveRootId);
        if (!mapped) continue;
        // Keep parent as the managed folder id (not virtual "root") so UI
        // can treat the SangamDrive folder as the browse root.
        if (file.parents?.[0] === managedRootFolderId) {
          mapped.googleParentId = managedRootFolderId;
        }
        page.push(mapped);
        if (recursive && mapped.isFolder && !seenFolders.has(mapped.googleFileId)) {
          queue.push(mapped.googleFileId);
        }
      }
      if (page.length > 0) yield page;

      pageToken = data.nextPageToken ?? undefined;
    } while (pageToken);
  }
}

/** Fetch raw thumbnail bytes using the account access token. */
export async function fetchDriveThumbnailBytes(
  accessToken: string,
  googleFileId: string,
  size = 400,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  const meta = await getDriveFilePreviewMeta(accessToken, googleFileId);
  if (!meta.thumbnailUrl) return null;

  const url =
    scaledThumb(meta.thumbnailUrl, size) ?? meta.thumbnailUrl;

  if (!isAllowedGoogleMediaUrl(url)) {
    return null;
  }

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    redirect: "error",
  });
  if (!response.ok) return null;

  const contentType = response.headers.get("content-type") ?? "image/jpeg";
  const arrayBuffer = await response.arrayBuffer();
  return { bytes: Buffer.from(arrayBuffer), contentType };
}

function scaledThumb(url: string, size: number): string | null {
  if (/=s\d+/.test(url)) return url.replace(/=s\d+/, `=s${size}`);
  return url;
}

/**
 * Stream file bytes from Drive (supports Range for video seeking).
 * Google Docs / Sheets / etc. are not binary-downloadable this way.
 */
export async function fetchDriveFileMedia(
  accessToken: string,
  googleFileId: string,
  options?: { range?: string | null },
): Promise<{
  body: ReadableStream<Uint8Array> | null;
  status: number;
  contentType: string;
  contentLength: string | null;
  contentRange: string | null;
  acceptRanges: string | null;
}> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${accessToken}`,
  };
  if (options?.range) {
    headers.Range = options.range;
  }

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(googleFileId)}?alt=media&supportsAllDrives=true`,
    { headers },
  );

  return {
    body: response.body,
    status: response.status,
    contentType:
      response.headers.get("content-type") ?? "application/octet-stream",
    contentLength: response.headers.get("content-length"),
    contentRange: response.headers.get("content-range"),
    acceptRanges: response.headers.get("accept-ranges"),
  };
}

/** @deprecated Prefer listAllMyDriveFiles */
export async function listAppAccessibleDriveFiles(
  accessToken: string,
): Promise<DriveListedFile[]> {
  return listAllMyDriveFiles(accessToken);
}

/** Best-effort revoke; ignore failures (token may already be dead). */
export async function revokeGoogleToken(token: string): Promise<void> {
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  } catch {
    // ignore
  }
}
