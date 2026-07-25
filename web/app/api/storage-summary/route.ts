import { NextResponse } from "next/server";
import { getStorageSummary } from "@/features/storage/service";
import { requireSessionUser } from "@/lib/auth/session";
import { errorResponse } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser();
    const refresh =
      new URL(request.url).searchParams.get("refresh") === "1";
    const summary = await getStorageSummary(user.id, { refresh });

    return NextResponse.json(summary, {
      headers: {
        "Cache-Control": refresh
          ? "no-store"
          : "private, max-age=60",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
