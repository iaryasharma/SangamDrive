import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkRateLimit,
  enforceRateLimit,
  isDistributedRateLimitEnabled,
} from "../../web/lib/rate-limit.ts";

describe("in-memory sliding window", () => {
  it("allows up to the limit then rejects with a retry hint", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i += 1) {
      assert.equal(checkRateLimit(key, 3, 60_000).ok, true);
    }
    const blocked = checkRateLimit(key, 3, 60_000);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSec >= 1);
  });

  it("keeps buckets independent per key", () => {
    const suffix = Math.random();
    assert.equal(checkRateLimit(`a:${suffix}`, 1, 60_000).ok, true);
    assert.equal(checkRateLimit(`b:${suffix}`, 1, 60_000).ok, true);
    assert.equal(checkRateLimit(`a:${suffix}`, 1, 60_000).ok, false);
  });

  it("forgets timestamps older than the window", async () => {
    const key = `expiry:${Math.random()}`;
    assert.equal(checkRateLimit(key, 1, 20).ok, true);
    assert.equal(checkRateLimit(key, 1, 20).ok, false);
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(checkRateLimit(key, 1, 20).ok, true);
  });
});

/** Runs `fn` with Upstash env vars removed, so no test ever hits a real Redis. */
async function withoutUpstash<T>(fn: () => Promise<T> | T): Promise<T> {
  const saved = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  };
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  try {
    return await fn();
  } finally {
    if (saved.url) process.env.UPSTASH_REDIS_REST_URL = saved.url;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (saved.token) process.env.UPSTASH_REDIS_REST_TOKEN = saved.token;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
  }
}

describe("enforceRateLimit backend selection", () => {
  it("needs both URL and token to use the distributed backend", async () => {
    await withoutUpstash(() => {
      assert.equal(isDistributedRateLimitEnabled(), false);
      process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
      assert.equal(isDistributedRateLimitEnabled(), false);
      process.env.UPSTASH_REDIS_REST_TOKEN = "token";
      assert.equal(isDistributedRateLimitEnabled(), true);
    });
  });

  it("falls back to the in-memory limiter when Upstash is unconfigured", async () => {
    await withoutUpstash(async () => {
      const key = `fallback:${Math.random()}`;
      assert.equal((await enforceRateLimit(key, 2, 60_000)).ok, true);
      assert.equal((await enforceRateLimit(key, 2, 60_000)).ok, true);
      assert.equal((await enforceRateLimit(key, 2, 60_000)).ok, false);
    });
  });
});
