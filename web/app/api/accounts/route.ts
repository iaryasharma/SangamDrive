import { NextResponse } from "next/server";
import { z } from "zod";
import { listConnectedAccounts } from "@/features/accounts/service";
import { requireSessionUser } from "@/lib/auth/session";
import { OAUTH_STATE_COOKIE, RATE_LIMITS } from "@/lib/constants";
import { AppError, errorResponse, jsonError } from "@/lib/errors";
import { buildDriveAuthUrl } from "@/lib/google/oauth";
import { createDriveOAuthState } from "@/lib/oauth-state";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireSessionUser();
    const accounts = await listConnectedAccounts(user.id);
    return NextResponse.json({ accounts });
  } catch (error) {
    return errorResponse(error);
  }
}

const connectBodySchema = z.object({
  accessMode: z.enum(["managed", "full"]).default("managed"),
});

/**
 * Start Drive OAuth. Body: `{ accessMode?: "managed" | "full" }`.
 * Returns JSON `{ url }` for fetch clients, or redirects when `?redirect=1`.
 */
export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();

    let body: unknown = {};
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      body = await request.json().catch(() => ({}));
    }
    const { accessMode } = connectBodySchema.parse(body);

    const limited = await enforceRateLimit(
      `connect:${user.id}`,
      RATE_LIMITS.connect.limit,
      RATE_LIMITS.connect.windowMs,
    );
    if (!limited.ok) {
      return jsonError(
        "rate_limited",
        `Too many connect attempts. Try again in ${limited.retryAfterSec}s.`,
        429,
      );
    }

    const state = createDriveOAuthState(user.id, accessMode);
    const url = buildDriveAuthUrl(state, accessMode);

    const wantsRedirect =
      new URL(request.url).searchParams.get("redirect") === "1";
    const response = wantsRedirect
      ? NextResponse.redirect(url)
      : NextResponse.json({ url, accessMode });

    response.cookies.set(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10,
    });

    return response;
  } catch (error) {
    if (error instanceof AppError) {
      return jsonError(error.code, error.message, error.status);
    }
    return errorResponse(error);
  }
}
