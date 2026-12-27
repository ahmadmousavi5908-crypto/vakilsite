import test from "node:test";
import assert from "node:assert/strict";
import { withPublicImageCacheHeaders } from "../../src/lib/cache/optimized-image-headers.mjs";

test("adds a seven-day public edge policy to successful image responses", () => {
  const response = new Response("image", {
    status: 200,
    headers: { "Content-Type": "image/webp", Vary: "Accept-Encoding" },
  });
  const result = withPublicImageCacheHeaders(response);
  assert.equal(result.headers.get("Cache-Control"), "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400");
  assert.equal(result.headers.get("Cloudflare-CDN-Cache-Control"), "public, max-age=604800, stale-while-revalidate=86400");
  assert.equal(result.headers.get("Vary"), "Accept-Encoding, Accept");
});

test("does not add public caching to errors or non-image responses", () => {
  const error = new Response("missing", { status: 404 });
  const html = new Response("<html/>", { headers: { "Content-Type": "text/html" } });
  assert.equal(withPublicImageCacheHeaders(error), error);
  assert.equal(withPublicImageCacheHeaders(html), html);
});

test("preserves existing Accept variation without duplicates", () => {
  const response = new Response("image", {
    headers: { "Content-Type": "image/avif", Vary: "accept, Origin" },
  });
  const result = withPublicImageCacheHeaders(response);
  assert.equal(result.headers.get("Vary"), "accept, Origin");
});

test("does not cache responses with Set-Cookie or Vary star", () => {
  const cookie = new Response("image", {
    headers: { "Content-Type": "image/jpeg", "Set-Cookie": "session=secret" },
  });
  const star = new Response("image", {
    headers: { "Content-Type": "image/jpeg", Vary: "*" },
  });
  assert.equal(withPublicImageCacheHeaders(cookie), cookie);
  assert.equal(withPublicImageCacheHeaders(star), star);
});
