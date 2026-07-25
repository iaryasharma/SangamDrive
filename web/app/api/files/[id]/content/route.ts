import { getFileMediaStreamForUser } from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    const range = request.headers.get("range");

    const media = await getFileMediaStreamForUser(user.id, id, range);

    const headers = new Headers();
    headers.set("Content-Type", media.contentType || media.mimeType);
    headers.set("Cache-Control", "private, max-age=60");
    headers.set(
      "Content-Disposition",
      `inline; filename*=UTF-8''${encodeURIComponent(media.name)}`,
    );
    if (media.contentLength) {
      headers.set("Content-Length", media.contentLength);
    }
    if (media.contentRange) {
      headers.set("Content-Range", media.contentRange);
    }
    headers.set("Accept-Ranges", media.acceptRanges ?? "bytes");

    return new Response(media.body, {
      status: media.status,
      headers,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
