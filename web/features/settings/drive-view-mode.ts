import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { DriveViewMode } from "@prisma/client";

export type { DriveViewMode };

/**
 * UI preference, capped by whether any connected account has full `drive` scope.
 */
export async function getDriveViewMode(userId: string): Promise<DriveViewMode> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { driveViewMode: true },
  });
  const preferred = user?.driveViewMode ?? "managed";
  if (preferred === "managed") return "managed";

  const hasFullScope = await prisma.connectedAccount.findFirst({
    where: { userId, accessMode: "full" },
    select: { id: true },
  });
  return hasFullScope ? "full" : "managed";
}

/** Per-account sync/list ceiling: OAuth scope wins over UI preference. */
export function effectiveAccountViewMode(
  accountAccessMode: DriveViewMode,
  userPreferred: DriveViewMode,
): DriveViewMode {
  if (accountAccessMode === "managed") return "managed";
  return userPreferred;
}

export async function setDriveViewMode(
  userId: string,
  mode: DriveViewMode,
): Promise<DriveViewMode> {
  if (mode === "full") {
    const hasFullScope = await prisma.connectedAccount.findFirst({
      where: { userId, accessMode: "full" },
      select: { id: true },
    });
    if (!hasFullScope) {
      throw new AppError(
        "forbidden",
        "Full Drive view needs at least one account reconnected with full Drive access.",
        403,
      );
    }
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { driveViewMode: mode },
    select: { driveViewMode: true },
  });
  return user.driveViewMode;
}

export async function userHasFullAccessAccount(userId: string): Promise<boolean> {
  const row = await prisma.connectedAccount.findFirst({
    where: { userId, accessMode: "full" },
    select: { id: true },
  });
  return Boolean(row);
}
