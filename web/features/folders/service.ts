import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export type PublicVirtualFolder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
};

export async function getVirtualFolder(
  userId: string,
  folderId: string,
): Promise<PublicVirtualFolder | null> {
  const folder = await prisma.virtualFolder.findFirst({
    where: { id: folderId, userId },
  });
  if (!folder) return null;
  return {
    id: folder.id,
    name: folder.name,
    parentId: folder.parentId,
    createdAt: folder.createdAt.toISOString(),
  };
}

export async function listVirtualFolders(
  userId: string,
  parentId?: string | null,
): Promise<PublicVirtualFolder[]> {
  const folders = await prisma.virtualFolder.findMany({
    where: {
      userId,
      parentId: parentId === undefined ? undefined : parentId,
    },
    orderBy: { name: "asc" },
  });

  return folders.map((folder) => ({
    id: folder.id,
    name: folder.name,
    parentId: folder.parentId,
    createdAt: folder.createdAt.toISOString(),
  }));
}

export async function createVirtualFolder(params: {
  userId: string;
  name: string;
  parentId?: string | null;
}): Promise<PublicVirtualFolder> {
  const name = params.name.trim();
  if (!name) {
    throw new AppError("validation_error", "Folder name is required.", 400);
  }

  if (params.parentId) {
    const parent = await prisma.virtualFolder.findFirst({
      where: { id: params.parentId, userId: params.userId },
    });
    if (!parent) {
      throw new AppError("not_found", "Parent folder not found.", 404);
    }
  }

  const folder = await prisma.virtualFolder.create({
    data: {
      userId: params.userId,
      name,
      parentId: params.parentId ?? null,
    },
  });

  return {
    id: folder.id,
    name: folder.name,
    parentId: folder.parentId,
    createdAt: folder.createdAt.toISOString(),
  };
}

export async function deleteVirtualFolder(
  userId: string,
  folderId: string,
): Promise<void> {
  const folder = await prisma.virtualFolder.findFirst({
    where: { id: folderId, userId },
  });
  if (!folder) {
    throw new AppError("not_found", "Folder not found.", 404);
  }

  // Children cascade; files get virtualFolderId set null via FK.
  await prisma.virtualFolder.delete({ where: { id: folder.id } });
}

export async function moveFileToVirtualFolder(params: {
  userId: string;
  fileId: string;
  folderId: string | null;
}): Promise<void> {
  const file = await prisma.file.findFirst({
    where: {
      id: params.fileId,
      connectedAccount: { userId: params.userId },
    },
  });
  if (!file) {
    throw new AppError("not_found", "File not found.", 404);
  }

  if (params.folderId) {
    const folder = await prisma.virtualFolder.findFirst({
      where: { id: params.folderId, userId: params.userId },
    });
    if (!folder) {
      throw new AppError("not_found", "Folder not found.", 404);
    }
  }

  await prisma.file.update({
    where: { id: file.id },
    data: { virtualFolderId: params.folderId },
  });
}
