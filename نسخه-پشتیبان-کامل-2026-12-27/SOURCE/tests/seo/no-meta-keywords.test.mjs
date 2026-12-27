import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("public metadata does not emit ignored meta-keyword lists", () => {
  const paths = [
    "../../src/app/services/[slug]/page.js",
    "../../src/app/services/page.js",
    "../../src/app/legal-library/page.js",
    "../../src/app/legal-glossary/page.js",
  ];

  for (const path of paths) {
    assert.doesNotMatch(read(path), /^\s*keywords\s*:/m, `Unexpected meta keywords in ${path}`);
  }
});

test("article topic keywords remain in BlogPosting JSON-LD, not page metadata", () => {
  const articlePage = read("../../src/app/articles/[slug]/page.js");
  assert.ok(articlePage.includes("const structuredKeywords ="));
  assert.ok(articlePage.includes("keywords: structuredKeywords.join(\"\, \")"));
});
