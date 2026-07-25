import { NextResponse } from "next/server";
import { z } from "zod";
import { listDriveFoldersForUser } from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

const querySchema = z.object({
  accountId: z.string().optional(),
  parentId: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser();
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.parse({
      accountId: searchParams.get("accountId") ?? undefined,
      parentId: searchParams.get("parentId") ?? undefined,
    });

    const folders = await listDriveFoldersForUser(user.id, parsed);
    return NextResponse.json({ folders });
  } catch (error) {
    return errorResponse(error);
  }
}
