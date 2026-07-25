import { NextResponse } from "next/server";
import { z } from "zod";
import { listFilesForUser } from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

const querySchema = z.object({
  limit: z.coerce.number().int().positive().max(200).optional(),
  cursor: z.string().optional(),
  accountId: z.string().optional(),
  folderId: z.string().nullable().optional(),
  driveFolderId: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser();
    const { searchParams } = new URL(request.url);
    const folderParam = searchParams.get("folderId");
    const parsed = querySchema.parse({
      limit: searchParams.get("limit") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
      accountId: searchParams.get("accountId") ?? undefined,
      folderId:
        folderParam === null
          ? undefined
          : folderParam === "" || folderParam === "root"
            ? null
            : folderParam,
      driveFolderId: searchParams.get("driveFolderId") ?? undefined,
    });

    const result = await listFilesForUser(user.id, parsed);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
