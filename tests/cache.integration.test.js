import assert from "node:assert/strict";
import { test } from "node:test";
import { CACHE_TTL_SECONDS, closeCache, invalidateCache, readThrough } from "../lib/cache.js";

const liveUrl = process.env.REDIS_URL || "";

test("cache entries expire on a short documented TTL", () => {
  assert.equal(CACHE_TTL_SECONDS, 30);
});

test("a redis outage falls back to PostgreSQL loader and does not throw", async () => {
  process.env.REDIS_URL = "redis://127.0.0.1:6399";
  await closeCache();
  let calls = 0;
  const value = await readThrough("takip:test:fallback", async () => {
    calls += 1;
    return { source: "database" };
  });
  assert.equal(calls, 1);
  assert.deepEqual(value, { source: "database" });
  await invalidateCache(["takip:test:fallback"]);
  await closeCache();
  if (liveUrl) process.env.REDIS_URL = liveUrl;
  else delete process.env.REDIS_URL;
});

test(
  "a cache hit skips the loader until the key is invalidated",
  { skip: !liveUrl && "REDIS_URL tanımlı değil" },
  async () => {
    process.env.REDIS_URL = liveUrl;
    await closeCache();
    const key = `takip:test:hit:${Date.now()}`;
    let calls = 0;
    const loader = async () => {
      calls += 1;
      return { n: calls };
    };
    assert.deepEqual(await readThrough(key, loader), { n: 1 });
    assert.deepEqual(await readThrough(key, loader), { n: 1 });
    await invalidateCache([key]);
    assert.deepEqual(await readThrough(key, loader), { n: 2 });
    await invalidateCache([key]);
    await closeCache();
  },
);
