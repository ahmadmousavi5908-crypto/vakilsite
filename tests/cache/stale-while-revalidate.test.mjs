import assert from "node:assert/strict";
import test from "node:test";
import { createStaleWhileRevalidateLoader } from "../../src/lib/cache/stale-while-revalidate.mjs";

test("shares the first in-flight load and caches its result", async () => {
  let calls = 0;
  let resolveLoad;
  const getValue = createStaleWhileRevalidateLoader(() => {
    calls += 1;
    return new Promise((resolve) => { resolveLoad = resolve; });
  });

  const first = getValue();
  const second = getValue();
  await Promise.resolve();
  assert.equal(calls, 1);
  resolveLoad("ready");
  assert.deepEqual(await Promise.all([first, second]), ["ready", "ready"]);
  assert.equal(await getValue(), "ready");
});

test("serves stale data immediately while refreshing in the background", async () => {
  let currentTime = 0;
  let calls = 0;
  let resolveRefresh;
  const getValue = createStaleWhileRevalidateLoader(() => {
    calls += 1;
    if (calls === 1) return Promise.resolve("old");
    return new Promise((resolve) => { resolveRefresh = resolve; });
  }, { ttlMs: 100, now: () => currentTime });

  assert.equal(await getValue(), "old");
  currentTime = 101;
  assert.equal(await getValue(), "old");
  await Promise.resolve();
  assert.equal(calls, 2);

  resolveRefresh("new");
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  currentTime = 150;
  assert.equal(await getValue(), "new");
});

test("keeps stale data available and throttles retries when refresh fails", async () => {
  let currentTime = 0;
  let calls = 0;
  const getValue = createStaleWhileRevalidateLoader(async () => {
    calls += 1;
    if (calls === 1) return "saved";
    throw new Error("temporary outage");
  }, { ttlMs: 10, retryMs: 5, now: () => currentTime });

  assert.equal(await getValue(), "saved");
  currentTime = 11;
  assert.equal(await getValue(), "saved");
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(calls, 2);

  currentTime = 13;
  assert.equal(await getValue(), "saved");
  assert.equal(calls, 2);
});
