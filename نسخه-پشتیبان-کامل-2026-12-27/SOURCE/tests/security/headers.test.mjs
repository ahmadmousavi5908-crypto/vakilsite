import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import nextConfig from "../../next.config.mjs";

test("Next.js responses include baseline security headers", async () => {
  const rules = await nextConfig.headers();
  const globalRule = rules.find((rule) => rule.source === "/:path*" && !rule.has);
  assert.ok(globalRule, "global response header rule exists");

  const headers = new Map(globalRule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.equal(headers.get("strict-transport-security"), "max-age=31536000");
  assert.equal(headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");

  const adminRule = rules.find((rule) => rule.source === "/admin/:path*");
  const apiRule = rules.find((rule) => rule.source === "/api/:path*");
  const navigatorRule = rules.find((rule) => rule.source === "/legal-navigator");
  assert.equal(adminRule?.headers.find((header) => header.key === "Cache-Control")?.value, "private, no-store");
  assert.equal(apiRule?.headers.find((header) => header.key === "Cache-Control")?.value, "private, no-store");
  const publicSocialRule = rules.find((rule) => rule.source === "/api/social-links");
  assert.equal(publicSocialRule?.headers.find((header) => header.key === "Cache-Control")?.value, "public, max-age=30, stale-while-revalidate=300");
  assert.equal(navigatorRule?.headers.find((header) => header.key === "Cache-Control")?.value, "public, max-age=0, stale-while-revalidate=300");
});

test("static Cloudflare assets include the same security baseline", async () => {
  const headersFile = await readFile(new URL("../../public/_headers", import.meta.url), "utf8");
  const globalRule = headersFile.match(/^\/\*\n((?: {2,}.+\n)+)/m);
  assert.ok(globalRule, "static asset global header rule exists");
  assert.match(globalRule[1], /Strict-Transport-Security: max-age=31536000/);
  assert.match(globalRule[1], /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\), payment=\(\), usb=\(\)/);
  assert.match(globalRule[1], /X-Content-Type-Options: nosniff/);
  assert.match(headersFile, /\/legal-navigator\n  Cache-Control: public,max-age=0,stale-while-revalidate=300/);
  assert.match(headersFile, /\/images\/\*\n  Cache-Control: public,max-age=86400,stale-while-revalidate=86400\n  CDN-Cache-Control: public,max-age=604800,stale-while-revalidate=86400/);
});
