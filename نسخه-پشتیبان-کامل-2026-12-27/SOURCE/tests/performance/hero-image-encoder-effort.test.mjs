import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const encoder = readFileSync(new URL("../../scripts/prepare-hero-image.mjs", import.meta.url), "utf8");

test("improves hero image compression effort without lowering visual quality settings", () => {
  assert.match(encoder, /format: "webp", quality: 60, effort: 6, width: 720/);
  assert.match(encoder, /format: "webp", quality: 60, effort: 6, width: variant\.width/);
  assert.match(encoder, /format: "avif", quality: 50, effort: 9, width: 720/);
  assert.match(encoder, /format: "avif", quality: 50, effort: 9, width: variant\.width/);
  assert.doesNotMatch(encoder, /quality: 50, effort: [0-8], width: (?:720|variant\.width)/);
  assert.doesNotMatch(encoder, /quality: 60, effort: [0-5], width: (?:720|variant\.width)/);
});
