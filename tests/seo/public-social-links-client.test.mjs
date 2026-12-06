import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createPublicSocialLinksLoader } from "../../src/lib/public-social-links-client.mjs";

const socialLinksRoute = readFileSync(new URL("../../src/app/api/social-links/route.js", import.meta.url), "utf8");

const componentPaths = [
  "../../src/components/RequestForm.jsx",
  "../../src/components/SocialContactDock.jsx",
  "../../src/components/SocialLinksPublic.jsx",
  "../../src/app/ai-assistant/page.js",
];

test("shares one in-flight public contact request across homepage components", async () => {
  let calls = 0;
  let resolveResponse;
  const fetcher = (url, options) => {
    calls += 1;
    assert.equal(url, "/api/social-links");
    assert.deepEqual(options, { cache: "no-store", credentials: "omit" });
    return new Promise((resolve) => { resolveResponse = resolve; });
  };
  const load = createPublicSocialLinksLoader(fetcher);

  const first = load();
  const second = load();
  assert.strictEqual(first, second);

  await Promise.resolve();
  assert.equal(calls, 1);

  resolveResponse({
    ok: true,
    json: async () => ({
      links: [{ platform: "bale", url: "https://ble.ir/example" }],
      channels: [{ platform: "whatsapp", url: "https://wa.me/989000000000" }],
    }),
  });

  assert.deepEqual(await first, {
    links: [{ platform: "bale", url: "https://ble.ir/example" }],
    channels: [{ platform: "whatsapp", url: "https://wa.me/989000000000" }],
  });

  const next = load();
  assert.notStrictEqual(next, first);
  await Promise.resolve();
  assert.equal(calls, 2);
});

test("loads contact settings through the public RLS client and exposes only public fields", () => {
  assert.match(socialLinksRoute, /createPublicClient\(\)/);
  assert.match(socialLinksRoute, /select\("phone"\)/);
  assert.match(socialLinksRoute, /Cache-Control.*s-maxage=60/);
  assert.match(socialLinksRoute, /status: 503/);
  assert.doesNotMatch(socialLinksRoute, /lib\/supabase\/server/);
  assert.doesNotMatch(socialLinksRoute, /select\([^)]*(?:address|postal_code|latitude|longitude|map_url)/);
});

test("clears a failed in-flight request so later calls can retry", async () => {
  let calls = 0;
  const load = createPublicSocialLinksLoader(async () => {
    calls += 1;
    return { ok: false, json: async () => ({}) };
  });

  await assert.rejects(load(), /could not be loaded/);
  await assert.rejects(load(), /could not be loaded/);
  assert.equal(calls, 2);
});

test("normalizes incomplete public contact payloads without changing the UI contract", async () => {
  const load = createPublicSocialLinksLoader(async () => ({
    ok: true,
    json: async () => ({ links: null, channels: "invalid" }),
  }));

  assert.deepEqual(await load(), { links: [], channels: [] });
});

test("all public contact components use the shared in-flight loader", () => {
  for (const path of componentPaths) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /loadPublicSocialLinks\(\)/);
    assert.doesNotMatch(source, /fetch\(["']\/api\/social-links/);
  }
});
