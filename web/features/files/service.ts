import { FILES_PAGE_SIZE, SYNC_MAX_FILES_PER_ACCOUNT, SYNC_PAGE_SIZE } from "@/lib/constants";
import { AppError } from "@/lib/errors";
import {
  decodeFileListCursor,
  encodeFileListCursor,
} from "@/lib/pagination";
import {
  deleteDriveFile,
  fetchDriveFileMedia,
  fetchDriveThumbnailBytes,
  getDriveFilePreviewMeta,
  isDriveQuotaExceeded,
  isDriveRateLimited,
  isRevokedOrUnauthorized,
  iterateManagedDriveFolderPages,
  iterateMyDriveFilePages,
} from "@/lib/google/drive";
import { fileBelongsToUser } from "@/features/authz/ownership";
import { ensureAccountRootFolder, getUsableAccessToken } from "@/features/accounts/service";
import { getDriveViewMode, effectiveAccountViewMode } from "@/features/settings/drive-view-mode";
import { prisma } from "@/lib/prisma";
import type { DriveViewMode, Prisma } from "@prisma/client";

export type PublicFile = {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: string;
  webViewLink: string | null;
  thumbnailUrl: string | null;
  googleFileId: string;
  googleParentId: string | null;
  isFolder: boolean;
  connectedAccountId: string;
  googleEmail: string;
  createdAt: string;
};

export type DriveNavFolder = {
  id: string;
  name: string;
  googleFileId: string;
  googleParentId: string | null;
  connectedAccountId: string;
  ownedByMe: boolean;
};

function toPublicFile(file: {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: bigint;
  webViewLink: string | null;
  thumbnailUrl: string | null;
  googleFileId: string;
  googleParentId: string | null;
  isFolder: boolean;
  connectedAccountId: string;
  createdAt: Date;
  connectedAccount: { googleEmail: string };
}): PublicFile {
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes.toString(),
    webViewLink: file.webViewLink,
    thumbnailUrl: file.thumbnailUrl,
    googleFileId: file.googleFileId,
    googleParentId: file.googleParentId,
    isFolder: file.isFolder,
    connectedAccountId: file.connectedAccountId,
    googleEmail: file.connectedAccount.googleEmail,
    createdAt: file.createdAt.toISOString(),
  };
}

export async function listFilesForUser(
  userId: string,
  options?: {
    limit?: number;
    cursor?: string;
    accountId?: string;
    /** Virtual Sangam folder id (optional org layer). */
    folderId?: string | null;
    /** Google Drive parent folder id (`root` = browse root for current mode). */
    driveFolderId?: string;
    viewMode?: DriveViewMode;
  },
): Promise<{ files: PublicFile[]; nextCursor: string | null }> {
  const limit = Math.min(
    Math.max(options?.limit ?? FILES_PAGE_SIZE, 1),
    200,
  );

  if (options?.accountId) {
    const owned = await prisma.connectedAccount.findFirst({
      where: { id: options.accountId, userId },
      select: { id: true },
    });
    if (!owned) {
      throw new AppError("not_found", "Connected account not found.", 404);
    }
  }

  if (options?.folderId) {
    const folder = await prisma.virtualFolder.findFirst({
      where: { id: options.folderId, userId },
      select: { id: true },
    });
    if (!folder) {
      throw new AppError("not_found", "Folder not found.", 404);
    }
  }

  const accounts = await prisma.connectedAccount.findMany({
    where: {
      userId,
      ...(options?.accountId ? { id: options.accountId } : {}),
    },
    select: { id: true, googleRootFolderId: true },
  });
  const accountIds = accounts.map((a) => a.id);

  if (accountIds.length === 0) {
    return { files: [], nextCursor: null };
  }

  const viewMode = options?.viewMode ?? (await getDriveViewMode(userId));
  if (viewMode === "managed" && options?.driveFolderId === "shared") {
    return { files: [], nextCursor: null };
  }

  const virtualFilter =
    options?.folderId === undefined
      ? {}
      : { virtualFolderId: options.folderId };

  const driveParent = buildDriveParentFilter({
    viewMode,
    driveFolderId: options?.driveFolderId,
    accounts,
  });

  const cursor = options?.cursor
    ? decodeFileListCursor(options.cursor)
    : null;
  if (options?.cursor && !cursor) {
    throw new AppError("validation_error", "Invalid pagination cursor.", 400);
  }

  const cursorFilter = cursor
    ? {
        OR: [
          { name: { gt: cursor.name } },
          { name: cursor.name, id: { lt: cursor.id } },
        ],
      }
    : null;

  const rows = await prisma.file.findMany({
    where: {
      AND: [
        {
          connectedAccountId: { in: accountIds },
          isFolder: false,
          ...virtualFilter,
          ...driveParent,
        },
        ...(cursorFilter ? [cursorFilter] : []),
      ],
    },
    orderBy: [{ name: "asc" }, { id: "desc" }],
    take: limit + 1,
    include: {
      connectedAccount: {
        select: { googleEmail: true },
      },
    },
  });

  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  const nextCursor =
    rows.length > limit && last
      ? encodeFileListCursor({ name: last.name, id: last.id })
      : null;

  return {
    files: page.map(toPublicFile),
    nextCursor,
  };
}

function buildDriveParentFilter(params: {
  viewMode: DriveViewMode;
  driveFolderId?: string;
  accounts: { id: string; googleRootFolderId: string | null }[];
}): Prisma.FileWhereInput {
  const { viewMode, driveFolderId, accounts } = params;

  if (driveFolderId === undefined) {
    return {};
  }

  if (viewMode === "managed") {
    if (driveFolderId === "shared") {
      return { id: { in: [] } };
    }
    if (driveFolderId === "root") {
      const clauses = accounts
        .filter((a) => a.googleRootFolderId)
        .map((a) => ({
          connectedAccountId: a.id,
          googleParentId: a.googleRootFolderId!,
        }));
      if (clauses.length === 0) return { id: { in: [] } };
      return { OR: clauses };
    }
    return { googleParentId: driveFolderId };
  }

  if (driveFolderId === "root") {
    return {
      OR: [{ googleParentId: "root" }, { googleParentId: null }],
      ownedByMe: true,
    };
  }
  if (driveFolderId === "shared") {
    return {
      ownedByMe: false,
      OR: [{ googleParentId: "shared" }, { googleParentId: "root" }],
    };
  }
  return { googleParentId: driveFolderId };
}

export async function listDriveFoldersForUser(
  userId: string,
  options?: {
    accountId?: string;
    parentId?: string;
    viewMode?: DriveViewMode;
  },
): Promise<DriveNavFolder[]> {
  const parentId = options?.parentId ?? "root";
  const viewMode = options?.viewMode ?? (await getDriveViewMode(userId));

  if (options?.accountId) {
    const owned = await prisma.connectedAccount.findFirst({
      where: { id: options.accountId, userId },
      select: { id: true },
    });
    if (!owned) {
      throw new AppError("not_found", "Connected account not found.", 404);
    }
  }

  const accounts = await prisma.connectedAccount.findMany({
    where: {
      userId,
      ...(options?.accountId ? { id: options.accountId } : {}),
    },
    select: { id: true, googleRootFolderId: true },
  });
  const accountIds = accounts.map((a) => a.id);

  if (viewMode === "managed" && parentId === "shared") {
    return [];
  }

  const parentFilter = buildDriveParentFilter({
    viewMode,
    driveFolderId: parentId,
    accounts,
  });

  const folders = await prisma.file.findMany({
    where: {
      connectedAccountId: { in: accountIds },
      isFolder: true,
      ...parentFilter,
    },
    orderBy: [{ ownedByMe: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      googleFileId: true,
      googleParentId: true,
      connectedAccountId: true,
      ownedByMe: true,
    },
  });

  return folders;
}

export async function getFileThumbnailForUser(
  userId: string,
  fileId: string,
  size = 400,
): Promise<{ bytes: Buffer; contentType: string }> {
  const file = await getOwnedFileOrThrow(userId, fileId);
  const accessToken = await getUsableAccessToken(
    userId,
    file.connectedAccountId,
  );

  try {
    const result = await fetchDriveThumbnailBytes(
      accessToken,
      file.googleFileId,
      size,
    );
    if (!result) {
      throw new AppError("preview_unavailable", "No thumbnail for this file.", 404);
    }
    return result;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isRevokedOrUnauthorized(error)) {
      await prisma.connectedAccount.update({
        where: { id: file.connectedAccountId },
        data: { status: "reconnect_required" },
      });
      throw new AppError(
        "reconnect_required",
        "This Google account needs to be reconnected.",
        409,
      );
    }
    throw error;
  }
}

/** Stream binary file content from Google Drive (images, videos, PDFs, etc.). */
export async function getFileMediaStreamForUser(
  userId: string,
  fileId: string,
  range?: string | null,
): Promise<{
  body: ReadableStream<Uint8Array> | null;
  status: number;
  contentType: string;
  contentLength: string | null;
  contentRange: string | null;
  acceptRanges: string | null;
  mimeType: string;
  name: string;
}> {
  const file = await getOwnedFileOrThrow(userId, fileId);

  if (file.isFolder || file.mimeType === "application/vnd.google-apps.folder") {
    throw new AppError("preview_unavailable", "Folders cannot be streamed.", 400);
  }

  // Google Docs editors need export, not alt=media.
  if (file.mimeType.startsWith("application/vnd.google-apps.")) {
    throw new AppError(
      "preview_unavailable",
      "Use Drive preview for Google Docs files.",
      415,
    );
  }

  const accessToken = await getUsableAccessToken(
    userId,
    file.connectedAccountId,
  );

  try {
    const media = await fetchDriveFileMedia(accessToken, file.googleFileId, {
      range,
    });
    if (media.status === 401 || media.status === 403) {
      await prisma.connectedAccount.update({
        where: { id: file.connectedAccountId },
        data: { status: "reconnect_required" },
      });
      throw new AppError(
        "reconnect_required",
        "This Google account needs to be reconnected.",
        409,
      );
    }
    if (media.status >= 400 || !media.body) {
      throw new AppError(
        "preview_unavailable",
        "Could not load file content from Google Drive.",
        media.status >= 400 ? media.status : 502,
      );
    }
    return {
      ...media,
      mimeType: file.mimeType,
      name: file.name,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isRevokedOrUnauthorized(error)) {
      await prisma.connectedAccount.update({
        where: { id: file.connectedAccountId },
        data: { status: "reconnect_required" },
      });
      throw new AppError(
        "reconnect_required",
        "This Google account needs to be reconnected.",
        409,
      );
    }
    throw error;
  }
}

export async function getDriveFolderByGoogleId(
  userId: string,
  googleFileId: string,
  accountId?: string,
): Promise<DriveNavFolder | null> {
  if (googleFileId === "root" || googleFileId === "shared") return null;

  const accountIds = accountId
    ? [accountId]
    : (
        await prisma.connectedAccount.findMany({
          where: { userId },
          select: { id: true },
        })
      ).map((a) => a.id);

  return prisma.file.findFirst({
    where: {
      connectedAccountId: { in: accountIds },
      googleFileId,
      isFolder: true,
    },
    select: {
      id: true,
      name: true,
      googleFileId: true,
      googleParentId: true,
      connectedAccountId: true,
      ownedByMe: true,
    },
  });
}

async function getOwnedFileOrThrow(userId: string, fileId: string) {
  const file = await prisma.file.findFirst({
    where: {
      id: fileId,
      connectedAccount: { userId },
    },
    include: {
      connectedAccount: true,
    },
  });
  // Defense in depth: query already scopes by userId; predicate keeps isolation explicit for tests.
  if (!file || !fileBelongsToUser(file, userId)) {
    throw new AppError("not_found", "File not found.", 404);
  }
  return file;
}

export async function getFileOpenLink(
  userId: string,
  fileId: string,
): Promise<{
  webViewLink: string;
  thumbnailUrl: string | null;
  googleFileId: string;
  mimeType: string;
  embedUrl: string;
}> {
  const file = await getOwnedFileOrThrow(userId, fileId);
  const accessToken = await getUsableAccessToken(
    userId,
    file.connectedAccountId,
  );

  try {
    const meta = await getDriveFilePreviewMeta(accessToken, file.googleFileId);
    const link = meta.webViewLink ?? file.webViewLink;
    if (!link) {
      throw new AppError(
        "preview_unavailable",
        "Google did not return a preview link for this file.",
        404,
      );
    }

    await prisma.file.update({
      where: { id: file.id },
      data: {
        webViewLink: link,
        ...(meta.thumbnailUrl ? { thumbnailUrl: meta.thumbnailUrl } : {}),
      },
    });

    return {
      webViewLink: link,
      thumbnailUrl: meta.thumbnailUrl ?? file.thumbnailUrl,
      googleFileId: file.googleFileId,
      mimeType: file.mimeType,
      embedUrl: `https://drive.google.com/file/d/${file.googleFileId}/preview`,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isRevokedOrUnauthorized(error)) {
      await prisma.connectedAccount.update({
        where: { id: file.connectedAccountId },
        data: { status: "reconnect_required" },
      });
      throw new AppError(
        "reconnect_required",
        "This Google account needs to be reconnected.",
        409,
      );
    }
    throw error;
  }
}

export async function deleteFileForUser(
  userId: string,
  fileId: string,
): Promise<void> {
  const file = await getOwnedFileOrThrow(userId, fileId);
  const accessToken = await getUsableAccessToken(
    userId,
    file.connectedAccountId,
  );

  try {
    await deleteDriveFile(accessToken, file.googleFileId);
  } catch (error) {
    // Already gone on Google — treat as success and clean local row.
    const status =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof (error as { code: unknown }).code === "number"
        ? (error as { code: number }).code
        : null;

    if (status !== 404) {
      if (isRevokedOrUnauthorized(error)) {
        await prisma.connectedAccount.update({
          where: { id: file.connectedAccountId },
          data: { status: "reconnect_required" },
        });
        throw new AppError(
          "reconnect_required",
          "This Google account needs to be reconnected.",
          409,
        );
      }
      throw error;
    }
  }

  await prisma.file.delete({ where: { id: file.id } });
}

/**
 * Syncs Drive metadata into local rows.
 * - managed: only the SangamDrive app folder tree (9Drive-style)
 * - full: entire My Drive / Shared listing
 * Page-by-page upsert; hard-capped per account. File bytes stay on Google.
 */
export async function syncFilesFromDrive(
  userId: string,
  options?: { accountId?: string },
): Promise<{
  synced: number;
  accounts: number;
  failedAccounts: string[];
  capped: boolean;
  mode: DriveViewMode;
}> {
  const viewMode = await getDriveViewMode(userId);
  const accounts = await prisma.connectedAccount.findMany({
    where: {
      userId,
      status: "healthy",
      ...(options?.accountId ? { id: options.accountId } : {}),
    },
    select: { id: true, googleEmail: true, accessMode: true },
  });

  if (options?.accountId && accounts.length === 0) {
    const any = await prisma.connectedAccount.findFirst({
      where: { id: options.accountId, userId },
      select: { status: true },
    });
    if (any?.status === "reconnect_required") {
      throw new AppError(
        "reconnect_required",
        "Reconnect this Google account so SangamDrive can read your Drive files.",
        409,
      );
    }
    throw new AppError("not_found", "Connected account not found.", 404);
  }

  let synced = 0;
  let capped = false;
  const failedAccounts: string[] = [];

  for (const account of accounts) {
    try {
      const accessToken = await getUsableAccessToken(userId, account.id);
      const remoteIds = new Set<string>();
      let accountSynced = 0;
      let accountCapped = false;
      const accountMode = effectiveAccountViewMode(
        account.accessMode,
        viewMode,
      );

      const pages =
        accountMode === "managed"
          ? iterateManagedDriveFolderPages(
              accessToken,
              await ensureAccountRootFolder(userId, account.id),
              { recursive: true, pageSize: SYNC_PAGE_SIZE },
            )
          : iterateMyDriveFilePages(accessToken, SYNC_PAGE_SIZE);

      for await (const page of pages) {
        for (const remote of page) {
          if (accountSynced >= SYNC_MAX_FILES_PER_ACCOUNT) {
            accountCapped = true;
            capped = true;
            break;
          }

          remoteIds.add(remote.googleFileId);
          await prisma.file.upsert({
            where: {
              connectedAccountId_googleFileId: {
                connectedAccountId: account.id,
                googleFileId: remote.googleFileId,
              },
            },
            create: {
              connectedAccountId: account.id,
              googleFileId: remote.googleFileId,
              name: remote.name,
              mimeType: remote.mimeType,
              sizeBytes: remote.sizeBytes,
              webViewLink: remote.webViewLink,
              thumbnailUrl: remote.thumbnailUrl,
              googleParentId: remote.googleParentId,
              isFolder: remote.isFolder,
              ownedByMe: remote.ownedByMe,
              ...(remote.createdAt ? { createdAt: remote.createdAt } : {}),
            },
            update: {
              name: remote.name,
              mimeType: remote.mimeType,
              sizeBytes: remote.sizeBytes,
              webViewLink: remote.webViewLink,
              thumbnailUrl: remote.thumbnailUrl,
              googleParentId: remote.googleParentId,
              isFolder: remote.isFolder,
              ownedByMe: remote.ownedByMe,
            },
          });
          accountSynced += 1;
          synced += 1;
        }

        if (accountCapped) break;
      }

      if (!accountCapped) {
        const local = await prisma.file.findMany({
          where: { connectedAccountId: account.id },
          select: { id: true, googleFileId: true },
        });
        const staleIds = local
          .filter((f) => !remoteIds.has(f.googleFileId))
          .map((f) => f.id);
        if (staleIds.length > 0) {
          const chunkSize = 500;
          for (let i = 0; i < staleIds.length; i += chunkSize) {
            await prisma.file.deleteMany({
              where: { id: { in: staleIds.slice(i, i + chunkSize) } },
            });
          }
        }
      }
    } catch (error) {
      if (error instanceof AppError && error.code === "reconnect_required") {
        failedAccounts.push(account.googleEmail);
        continue;
      }
      if (isDriveQuotaExceeded(error)) {
        throw new AppError(
          "drive_quota_exceeded",
          "This Google Drive is out of storage space.",
          507,
        );
      }
      if (isDriveRateLimited(error)) {
        throw new AppError(
          "drive_rate_limited",
          "Google Drive rate limit reached. Try again shortly.",
          429,
        );
      }
      if (isRevokedOrUnauthorized(error)) {
        await prisma.connectedAccount.update({
          where: { id: account.id },
          data: { status: "reconnect_required" },
        });
        failedAccounts.push(account.googleEmail);
        continue;
      }
      if (error instanceof AppError) throw error;
      console.error(
        `[sync] account ${account.id}`,
        error instanceof Error ? error.message : error,
      );
      failedAccounts.push(account.googleEmail);
    }
  }

  if (accounts.length > 0 && synced === 0 && failedAccounts.length === accounts.length) {
    throw new AppError(
      "reconnect_required",
      "Could not read Drive. Reconnect your Google account(s) with Drive access.",
      409,
    );
  }

  return {
    synced,
    accounts: accounts.length,
    failedAccounts,
    capped,
    mode: viewMode,
  };
}
