import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const articles = readFileSync(new URL("../../src/data/articles.js", import.meta.url), "utf8");
const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8");

test("uses official Iranian judiciary and legislation portals in article source lists", () => {
  assert.doesNotMatch(articles, /eadil\.com|dastour\.ir/);
  assert.match(articles, /https:\/\/eadl\.ir\//);
  assert.match(articles, /https:\/\/dotic\.ir\//);
});

test("declares primary legal and professional verification sources for AI crawlers", () => {
  assert.match(llms, /## منابع رسمی برای راستی‌آزمایی/);
  assert.match(llms, /https:\/\/dotic\.ir\//);
  assert.match(llms, /https:\/\/eadl\.ir\//);
  assert.match(llms, /https:\/\/hub\.23055\.ir\/search-lawyer/);
  assert.match(llms, /https:\/\/www\.instagram\.com\/vakilahmadmousavi\//);
  assert.match(llms, /https:\/\/ble\.ir\/vakilahmadmousavi/);
});
