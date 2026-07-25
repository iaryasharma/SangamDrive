import { NextResponse } from "next/server";
import {
  deleteFileForUser,
  getFileOpenLink,
} from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    const result = await getFileOpenLink(user.id, id);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    await deleteFileForUser(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
