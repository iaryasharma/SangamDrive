import { NextResponse } from "next/server";
import { z } from "zod";
import { syncFilesFromDrive } from "@/features/files/service";
import { requireSessionUser } from "@/lib/auth/session";
import { RATE_LIMITS } from "@/lib/constants";
import { errorResponse, jsonError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  accountId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const json = await request.json().catch(() => ({}));
    const parsed = bodySchema.parse(json);

    const limited = await enforceRateLimit(
      `sync:${user.id}`,
      RATE_LIMITS.sync.limit,
      RATE_LIMITS.sync.windowMs,
    );
    if (!limited.ok) {
      return jsonError(
        "rate_limited",
        `Sync rate limit reached. Try again in ${limited.retryAfterSec}s.`,
        429,
      );
    }

    const result = await syncFilesFromDrive(user.id, {
      accountId: parsed.accountId,
    });

    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
