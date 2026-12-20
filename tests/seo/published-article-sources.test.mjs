import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  mapPublishedEditorialRecord,
  resolvePublishedArticleSources,
} from "../../src/lib/mavis/editorial-content-core.mjs";
import { OFFICIAL_ARTICLE_SOURCES } from "../../src/data/official-article-sources.mjs";

test("uses top-level CMS sources when published content snapshots omit them", () => {
  const mapped = mapPublishedEditorialRecord({
    slug: "civil-claim-checklist",
    status: "published",
    published_at: "2026-12-17T00:00:00.000Z",
    published_content: {
      title: "پیش از طرح دعوای حقوقی، چه چیزهایی را باید آماده کنیم؟",
      content: { intro: "مقدمه", sections: [], sources: [] },
      sources: [],
    },
    sources: [{
      title: "متن ماده ۵۱ قانون آیین دادرسی مدنی",
      url: "https://law-ir.ir/law/cat/1525/",
      source_type: "secondary",
    }],
  }, {
    fallbackSources: OFFICIAL_ARTICLE_SOURCES["civil-claim-checklist"],
  });

  assert.equal(mapped.sources.length, 2);
  assert.equal(mapped.sources[0].source_type, "other");
  assert.equal(mapped.sources[0].relation_type, "secondary_reference");
  assert.equal(mapped.sources[1].source_type, "official_law");
  assert.equal(mapped.sources[1].relation_type, "primary_authority");
  assert.equal(mapped.sources[1].url, "https://dotic.ir/news/5077");
});

test("keeps CMS sources and appends only verified primary fallback sources", () => {
  const sources = resolvePublishedArticleSources({
    contentSources: [{
      title: "Secondary source",
      url: "https://law-ir.ir/law/cat/1525/",
      source_type: "secondary",
    }],
    snapshotSources: [{ title: "Ignored snapshot source", url: "https://example.com/snapshot" }],
    recordSources: [{ title: "Ignored record source", url: "https://example.com/record" }],
  }, [
    { title: "Legacy secondary", url: "https://example.com/legacy", source_type: "other", relation_type: "secondary_reference" },
    { label: "Official law", url: "https://dotic.ir/news/5077", source_type: "official_law", relation_type: "primary_authority" },
  ]);

  assert.deepEqual(sources.map((source) => source.url), [
    "https://law-ir.ir/law/cat/1525/",
    "https://dotic.ir/news/5077",
  ]);
});

test("uses legacy and official sources when the CMS record has no source list", () => {
  const sources = resolvePublishedArticleSources({
    contentSources: [],
    snapshotSources: [],
    recordSources: [],
  }, [
    { label: "Legacy secondary", url: "https://law-ir.ir/law/cat/1525/" },
    { label: "Official law", url: "https://dotic.ir/news/5077", source_type: "official_law", relation_type: "primary_authority" },
  ]);

  assert.equal(sources.length, 2);
  assert.equal(sources[0].relation_type, "secondary_reference");
  assert.equal(sources[1].relation_type, "primary_authority");
});

test("keeps unique safe URLs and filters invalid source URLs", () => {
  const sources = resolvePublishedArticleSources({
    contentSources: [
      { label: "One", url: "https://dotic.ir/news/5077", source_type: "official_law", relation_type: "primary_authority" },
      { label: "Invalid", url: "javascript:alert(1)" },
    ],
  }, [
    { label: "Duplicate", url: "https://dotic.ir/news/5077", source_type: "official_law", relation_type: "primary_authority" },
    { label: "Second", url: "https://dotic.ir/news/5584", source_type: "official_law", relation_type: "primary_authority" },
  ]);

  assert.deepEqual(sources.map((source) => source.url), [
    "https://dotic.ir/news/5077",
    "https://dotic.ir/news/5584",
  ]);
});

test("provides direct official Dotic law sources for published legal articles", () => {
  const expectedSlugs = [
    "inheritance-certificate-and-estate-division-1405",
    "civil-claim-checklist",
    "criminal-investigation-lawyer",
    "contract-before-signing",
    "family-dispute-first-steps",
    "check-and-promissory-note-claim",
    "mahrieh-and-family-financial-claims",
    "appeal-against-court-judgment",
    "civil-judgment-enforcement",
    "property-dispute-documents",
    "fraud-and-breach-of-trust-complaint",
    "difference-khale-yad-eviction-tasarruf-adwani",
  ];

  for (const slug of expectedSlugs) {
    assert.ok(OFFICIAL_ARTICLE_SOURCES[slug]?.some((source) => source.url.startsWith("https://dotic.ir/news/")), slug);
  }
});

test("does not render an empty legal source section on article pages", () => {
  const articlePage = readFileSync(new URL("../../src/app/articles/[slug]/page.js", import.meta.url), "utf8");
  const publishedEditorial = readFileSync(new URL("../../src/lib/mavis/published-editorial.js", import.meta.url), "utf8");
  assert.match(articlePage, /article\.sources\.length\s*\?/);
});
