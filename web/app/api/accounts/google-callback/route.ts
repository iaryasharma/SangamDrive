import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectAccountFromCode } from "@/features/accounts/service";
import { requireSessionUser } from "@/lib/auth/session";
import { requireAppUrl } from "@/lib/app-url";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import {
  parseDriveOAuthState,
  verifyDriveOAuthState,
} from "@/lib/oauth-state";

function accountsRedirect(error?: string) {
  const base = requireAppUrl();
  const url = new URL("/accounts", base);
  if (error) {
    url.searchParams.set("error", error);
  }
  const response = NextResponse.redirect(url);
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return accountsRedirect("google_denied");
  }

  if (!code || !state) {
    return accountsRedirect("missing_code");
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!expectedState || expectedState !== state) {
    return accountsRedirect("invalid_state");
  }

  try {
    const user = await requireSessionUser();

    if (!verifyDriveOAuthState(state, user.id)) {
      return accountsRedirect("invalid_state");
    }

    const parsed = parseDriveOAuthState(state);
    if (!parsed) {
      return accountsRedirect("invalid_state");
    }

    await connectAccountFromCode({
      userId: user.id,
      email: user.email,
      code,
      accessMode: parsed.accessMode,
    });
    return accountsRedirect();
  } catch (error) {
    console.error(
      "[google-callback]",
      error instanceof Error ? error.message : error,
    );
    const message =
      error instanceof Error && error.message.includes("refresh token")
        ? "missing_refresh_token"
        : error instanceof Error && error.message.includes("NEXT_PUBLIC_APP_URL")
          ? "connect_failed"
          : "connect_failed";
    return accountsRedirect(message);
  }
}
