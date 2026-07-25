import { google } from "googleapis";
import {
  TOKEN_EXPIRY_BUFFER_MS,
  driveScopeForAccessMode,
  type DriveAccessMode,
} from "@/lib/constants";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

export function getGoogleOAuthClient() {
  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
    requireEnv("GOOGLE_DRIVE_REDIRECT_URI"),
  );
}

export function buildDriveAuthUrl(
  state: string,
  accessMode: DriveAccessMode,
): string {
  const client = getGoogleOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [driveScopeForAccessMode(accessMode)],
    include_granted_scopes: false,
    state,
  });
}

export type ExchangedTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

export async function exchangeDriveCode(code: string): Promise<ExchangedTokens> {
  const client = getGoogleOAuthClient();
  const { tokens } = await client.getToken(code);

  if (!tokens.access_token) {
    throw new Error("Google did not return an access token");
  }
  if (!tokens.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. Disconnect the app in Google Account permissions and try again.",
    );
  }

  const expiresAt = tokens.expiry_date
    ? new Date(tokens.expiry_date)
    : new Date(Date.now() + 3600_000);

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt,
  };
}

export async function fetchGoogleAccountProfile(accessToken: string): Promise<{
  email: string;
  accountId: string;
}> {
  const drive = createAuthedDriveClient(accessToken);
  const { data } = await drive.about.get({
    fields: "user(emailAddress,permissionId,displayName)",
  });

  const email = data.user?.emailAddress;
  const accountId = data.user?.permissionId;

  if (!email || !accountId) {
    throw new Error("Could not read Google account email from Drive");
  }

  return { email, accountId };
}

export type DecryptedTokenBundle = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

/**
 * Ensures a usable access token, refreshing when within the expiry buffer.
 * Caller persists updated tokens when `didRefresh` is true.
 */
export async function ensureFreshAccessToken(
  bundle: DecryptedTokenBundle,
): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date; didRefresh: boolean }> {
  const needsRefresh =
    bundle.expiresAt.getTime() - Date.now() <= TOKEN_EXPIRY_BUFFER_MS;

  if (!needsRefresh) {
    return {
      accessToken: bundle.accessToken,
      refreshToken: bundle.refreshToken,
      expiresAt: bundle.expiresAt,
      didRefresh: false,
    };
  }

  const client = getGoogleOAuthClient();
  client.setCredentials({
    access_token: bundle.accessToken,
    refresh_token: bundle.refreshToken,
  });

  const { credentials } = await client.refreshAccessToken();
  if (!credentials.access_token) {
    throw new Error("Failed to refresh Google access token");
  }

  return {
    accessToken: credentials.access_token,
    refreshToken: credentials.refresh_token ?? bundle.refreshToken,
    expiresAt: credentials.expiry_date
      ? new Date(credentials.expiry_date)
      : new Date(Date.now() + 3600_000),
    didRefresh: true,
  };
}

export function createAuthedDriveClient(accessToken: string) {
  const client = getGoogleOAuthClient();
  client.setCredentials({ access_token: accessToken });
  return google.drive({ version: "v3", auth: client });
}
