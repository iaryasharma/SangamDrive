import { NextResponse } from "next/server";
import { deleteVirtualFolder } from "@/features/folders/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    await deleteVirtualFolder(user.id, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
