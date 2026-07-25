import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const crypto = require("../web/lib/crypto.ts") as typeof import("../web/lib/crypto");

test("encrypt → decrypt round-trips a sample token", () => {
  const sample = "ya29.a0AfH6SMB-example-access-token";
  const encrypted = crypto.encryptToken(sample);
  assert.notEqual(encrypted, sample);
  assert.equal(crypto.decryptToken(encrypted), sample);
});

test("decrypt with wrong key fails safely", () => {
  const sample = "1//0example-refresh-token";
  const encrypted = crypto.encryptToken(sample);

  const previous = process.env.TOKEN_ENCRYPTION_KEY!;
  process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");

  assert.throws(() => crypto.decryptToken(encrypted), (error: unknown) => {
    assert.ok(error instanceof crypto.CryptoError);
    assert.match((error as Error).message, /Decryption failed/);
    return true;
  });

  process.env.TOKEN_ENCRYPTION_KEY = previous;
});
