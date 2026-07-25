import { getFileThumbnailForUser } from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const size = Number(searchParams.get("size") ?? "400");
    const safeSize = Number.isFinite(size)
      ? Math.min(Math.max(size, 40), 1600)
      : 400;

    const { bytes, contentType } = await getFileThumbnailForUser(
      user.id,
      id,
      safeSize,
    );

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
