import assert from "node:assert/strict";
import test from "node:test";

/**
 * Optional live API smoke tests.
 * Run with: TEST_BASE_URL=http://localhost:3000 npm test
 * Skipped in CI unless TEST_BASE_URL is set (avoids requiring a running server).
 */
const base = process.env.TEST_BASE_URL?.replace(/\/$/, "");

test("GET /api/files without session is rejected", async (t) => {
  if (!base) {
    t.skip("Set TEST_BASE_URL to run live API auth checks");
    return;
  }
  const response = await fetch(`${base}/api/files`);
  assert.ok(
    response.status === 401 || response.status === 307 || response.status === 302,
    `expected auth challenge, got ${response.status}`,
  );
});

test("GET /api/storage-summary without session is rejected", async (t) => {
  if (!base) {
    t.skip("Set TEST_BASE_URL to run live API auth checks");
    return;
  }
  const response = await fetch(`${base}/api/storage-summary`);
  assert.ok(
    response.status === 401 || response.status === 307 || response.status === 302,
    `expected auth challenge, got ${response.status}`,
  );
});

test("POST /api/files/sync without session is rejected", async (t) => {
  if (!base) {
    t.skip("Set TEST_BASE_URL to run live API auth checks");
    return;
  }
  const response = await fetch(`${base}/api/files/sync`, { method: "POST" });
  assert.ok(
    response.status === 401 || response.status === 307 || response.status === 302,
    `expected auth challenge, got ${response.status}`,
  );
});
