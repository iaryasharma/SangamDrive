import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createVirtualFolder,
  listVirtualFolders,
} from "@/features/folders/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser();
    const { searchParams } = new URL(request.url);
    const parentParam = searchParams.get("parentId");
    const parentId =
      parentParam === null
        ? undefined
        : parentParam === "" || parentParam === "root"
          ? null
          : parentParam;

    const folders = await listVirtualFolders(user.id, parentId);
    return NextResponse.json({ folders });
  } catch (error) {
    return errorResponse(error);
  }
}

const createSchema = z.object({
  name: z.string().min(1).max(200),
  parentId: z.string().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const body = createSchema.parse(await request.json());
    const folder = await createVirtualFolder({
      userId: user.id,
      name: body.name,
      parentId: body.parentId,
    });
    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
