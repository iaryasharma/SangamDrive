import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getTokenEncryptionKeyBytes } from "@/lib/crypto";
import type { DriveAccessMode } from "@/lib/constants";

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

/**
 * Drive OAuth state: userId.accessMode.nonce.exp.sig (HMAC-SHA256).
 * Binds connect start to a specific SangamDrive user + chosen scope mode.
 */
export function createDriveOAuthState(
  userId: string,
  accessMode: DriveAccessMode,
): string {
  if (!userId) {
    throw new Error("userId required for OAuth state");
  }
  if (accessMode !== "managed" && accessMode !== "full") {
    throw new Error("invalid accessMode for OAuth state");
  }
  const nonce = randomBytes(16).toString("hex");
  const exp = String(Date.now() + OAUTH_STATE_TTL_MS);
  const payload = `${userId}.${accessMode}.${nonce}.${exp}`;
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function parseDriveOAuthState(state: string): {
  userId: string;
  accessMode: DriveAccessMode;
} | null {
  if (!state) return null;
  const parts = state.split(".");
  if (parts.length !== 5) return null;
  const [userId, accessMode, nonce, expStr, sig] = parts;
  if (!userId || !accessMode || !nonce || !expStr || !sig) return null;
  if (accessMode !== "managed" && accessMode !== "full") return null;
  return { userId, accessMode };
}

export function verifyDriveOAuthState(
  state: string,
  expectedUserId: string,
): boolean {
  if (!state || !expectedUserId) return false;

  const parts = state.split(".");
  if (parts.length !== 5) return false;

  const [userId, accessMode, nonce, expStr, sig] = parts;
  if (!userId || !accessMode || !nonce || !expStr || !sig) return false;
  if (userId !== expectedUserId) return false;
  if (accessMode !== "managed" && accessMode !== "full") return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const payload = `${userId}.${accessMode}.${nonce}.${expStr}`;
  const expectedSig = sign(payload);
  return safeEqualB64Url(sig, expectedSig);
}

function sign(payload: string): string {
  return createHmac("sha256", getTokenEncryptionKeyBytes())
    .update(payload)
    .digest("base64url");
}

function safeEqualB64Url(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
