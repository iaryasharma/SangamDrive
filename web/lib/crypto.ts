import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
const KEY_LENGTH_BYTES = 32;

export class CryptoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CryptoError";
  }
}

/** 32-byte key from TOKEN_ENCRYPTION_KEY (base64 or 64-char hex). */
export function getTokenEncryptionKeyBytes(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) {
    throw new CryptoError("TOKEN_ENCRYPTION_KEY is not set");
  }

  // Accept base64 (preferred) or 64-char hex.
  const key =
    /^[0-9a-fA-F]{64}$/.test(raw)
      ? Buffer.from(raw, "hex")
      : Buffer.from(raw, "base64");

  if (key.length !== KEY_LENGTH_BYTES) {
    throw new CryptoError(
      "TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes",
    );
  }

  return key;
}

function getEncryptionKey(): Buffer {
  return getTokenEncryptionKeyBytes();
}

/**
 * Encrypts a plaintext token for storage.
 * Output format: base64(iv | authTag | ciphertext)
 */
export function encryptToken(plaintext: string): string {
  if (!plaintext) {
    throw new CryptoError("Cannot encrypt empty token");
  }

  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH_BYTES,
  });

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, ciphertext]).toString("base64");
}

/**
 * Decrypts a token previously produced by encryptToken.
 * Throws CryptoError on wrong key / tampered payload (never returns garbage).
 */
export function decryptToken(payload: string): string {
  if (!payload) {
    throw new CryptoError("Cannot decrypt empty payload");
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(payload, "base64");
  } catch {
    throw new CryptoError("Invalid encrypted payload encoding");
  }

  const minLength = IV_LENGTH_BYTES + AUTH_TAG_LENGTH_BYTES + 1;
  if (buffer.length < minLength) {
    throw new CryptoError("Invalid encrypted payload length");
  }

  const iv = buffer.subarray(0, IV_LENGTH_BYTES);
  const authTag = buffer.subarray(
    IV_LENGTH_BYTES,
    IV_LENGTH_BYTES + AUTH_TAG_LENGTH_BYTES,
  );
  const ciphertext = buffer.subarray(IV_LENGTH_BYTES + AUTH_TAG_LENGTH_BYTES);

  try {
    const key = getEncryptionKey();
    const decipher = createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH_BYTES,
    });
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    throw new CryptoError("Decryption failed — wrong key or tampered data");
  }
}

/** Constant-time string compare helper for tests / future use. */
export function safeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}
