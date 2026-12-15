import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { PRACTICE_AREA_SEARCH_TITLES } from "../../src/lib/seo/practice-area-search-titles.mjs";

const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8");

test("llms.txt links every existing practice page with its canonical search title", () => {
  for (const [slug, title] of Object.entries(PRACTICE_AREA_SEARCH_TITLES)) {
    assert.ok(
      llms.includes(`[${title}](https://vakilahmadmousavi.ir/services/${slug})`),
      `Missing canonical llms.txt link for ${slug}`,
    );
  }
});
