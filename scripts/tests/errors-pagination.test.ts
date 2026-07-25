import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeFileListCursor,
  encodeFileListCursor,
} from "../../web/lib/pagination.ts";
import { classifyApiError } from "../../web/lib/api-errors.ts";
import { AppError } from "../../web/lib/errors.ts";

test("file list cursor round-trips", () => {
  const encoded = encodeFileListCursor({ name: "Alpha.txt", id: "cuid_1" });
  assert.deepEqual(decodeFileListCursor(encoded), {
    name: "Alpha.txt",
    id: "cuid_1",
  });
});

test("decodeFileListCursor rejects garbage", () => {
  assert.equal(decodeFileListCursor("not-valid"), null);
  assert.equal(decodeFileListCursor(""), null);
});

test("classifyApiError maps quota, rate limit, reconnect, network", () => {
  assert.equal(
    classifyApiError({ code: "drive_quota_exceeded" }),
    "drive_quota_exceeded",
  );
  assert.equal(classifyApiError({ status: 429 }), "drive_rate_limited");
  assert.equal(
    classifyApiError({ code: "reconnect_required" }),
    "reconnect_required",
  );
  assert.equal(classifyApiError({ networkFailed: true }), "network_error");
  assert.equal(classifyApiError({ message: "nope" }), "generic");
});

test("AppError carries code and status", () => {
  const error = new AppError("not_found", "File not found.", 404);
  assert.equal(error.code, "not_found");
  assert.equal(error.status, 404);
  assert.equal(error.message, "File not found.");
});
