import { encryptToken, decryptToken } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import {
  ensureFreshAccessToken,
  exchangeDriveCode,
  fetchGoogleAccountProfile,
  type DecryptedTokenBundle,
} from "@/lib/google/oauth";
import {
  ensureSangamDriveRootFolder,
  isRevokedOrUnauthorized,
  revokeGoogleToken,
} from "@/lib/google/drive";
import type { DriveAccessMode } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { ensureAppUser } from "@/lib/users";
import { invalidateStorageSummaryCache } from "@/features/storage/cache";

export type PublicConnectedAccount = {
  id: string;
  googleEmail: string;
  status: "healthy" | "reconnect_required";
  /** OAuth scope granted: managed = drive.file, full = drive */
  accessMode: DriveAccessMode;
  createdAt: string;
};

export async function listConnectedAccounts(
  userId: string,
): Promise<PublicConnectedAccount[]> {
  const accounts = await prisma.connectedAccount.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      googleEmail: true,
      status: true,
      accessMode: true,
      createdAt: true,
    },
  });

  return accounts.map((account) => ({
    id: account.id,
    googleEmail: account.googleEmail,
    status: account.status,
    accessMode: account.accessMode,
    createdAt: account.createdAt.toISOString(),
  }));
}

export async function connectAccountFromCode(params: {
  userId: string;
  email?: string | null;
  code: string;
  accessMode: DriveAccessMode;
}): Promise<PublicConnectedAccount> {
  await ensureAppUser({ id: params.userId, email: params.email });

  const tokens = await exchangeDriveCode(params.code);
  const profile = await fetchGoogleAccountProfile(tokens.accessToken);

  let rootFolderId: string | null = null;
  try {
    rootFolderId = await ensureSangamDriveRootFolder(tokens.accessToken);
  } catch {
    // Folder can be created later on first upload/sync
  }

  const account = await prisma.connectedAccount.upsert({
    where: {
      userId_googleEmail: {
        userId: params.userId,
        googleEmail: profile.email,
      },
    },
    create: {
      userId: params.userId,
      googleEmail: profile.email,
      googleAccountId: profile.accountId,
      encryptedAccessToken: encryptToken(tokens.accessToken),
      encryptedRefreshToken: encryptToken(tokens.refreshToken),
      accessTokenExpiresAt: tokens.expiresAt,
      googleRootFolderId: rootFolderId,
      accessMode: params.accessMode,
      status: "healthy",
    },
    update: {
      googleAccountId: profile.accountId,
      encryptedAccessToken: encryptToken(tokens.accessToken),
      encryptedRefreshToken: encryptToken(tokens.refreshToken),
      accessTokenExpiresAt: tokens.expiresAt,
      ...(rootFolderId ? { googleRootFolderId: rootFolderId } : {}),
      accessMode: params.accessMode,
      status: "healthy",
    },
    select: {
      id: true,
      googleEmail: true,
      status: true,
      accessMode: true,
      createdAt: true,
    },
  });

  invalidateStorageSummaryCache(params.userId);

  // Align user UI preference when they grant full access
  if (params.accessMode === "full") {
    await prisma.user.update({
      where: { id: params.userId },
      data: { driveViewMode: "full" },
    });
  }

  return {
    id: account.id,
    googleEmail: account.googleEmail,
    status: account.status,
    accessMode: account.accessMode,
    createdAt: account.createdAt.toISOString(),
  };
}

export async function getOwnedAccountOrThrow(userId: string, accountId: string) {
  const account = await prisma.connectedAccount.findFirst({
    where: { id: accountId, userId },
  });
  if (!account) {
    throw new AppError("not_found", "Connected account not found.", 404);
  }
  return account;
}

export async function getUsableAccessToken(
  userId: string,
  accountId: string,
): Promise<string> {
  const account = await getOwnedAccountOrThrow(userId, accountId);

  const bundle: DecryptedTokenBundle = {
    accessToken: decryptToken(account.encryptedAccessToken),
    refreshToken: decryptToken(account.encryptedRefreshToken),
    expiresAt: account.accessTokenExpiresAt,
  };

  try {
    const fresh = await ensureFreshAccessToken(bundle);
    if (fresh.didRefresh) {
      await prisma.connectedAccount.update({
        where: { id: account.id },
        data: {
          encryptedAccessToken: encryptToken(fresh.accessToken),
          encryptedRefreshToken: encryptToken(fresh.refreshToken),
          accessTokenExpiresAt: fresh.expiresAt,
          status: "healthy",
        },
      });
    }
    return fresh.accessToken;
  } catch (error) {
    if (isRevokedOrUnauthorized(error)) {
      await prisma.connectedAccount.update({
        where: { id: account.id },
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

/** Ensures the SangamDrive root folder exists and caches its id on the account. */
export async function ensureAccountRootFolder(
  userId: string,
  accountId: string,
): Promise<string> {
  const account = await getOwnedAccountOrThrow(userId, accountId);
  const accessToken = await getUsableAccessToken(userId, accountId);

  if (account.googleRootFolderId) {
    return account.googleRootFolderId;
  }

  const rootFolderId = await ensureSangamDriveRootFolder(accessToken);
  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: { googleRootFolderId: rootFolderId },
  });
  return rootFolderId;
}

export async function disconnectAccount(
  userId: string,
  accountId: string,
): Promise<void> {
  const account = await getOwnedAccountOrThrow(userId, accountId);

  try {
    const accessToken = decryptToken(account.encryptedAccessToken);
    await revokeGoogleToken(accessToken);
  } catch {
    // Best-effort revoke
  }

  await prisma.connectedAccount.delete({
    where: { id: account.id },
  });
  invalidateStorageSummaryCache(userId);
}
