import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { articles } from "../../src/data/articles.js";
import {
  getRelatedArticlesForPracticeArea,
  getRelatedPracticeAreaForArticle,
} from "../../src/lib/seo/article-related-practice-area.mjs";

test("maps published articles to one relevant canonical service page", () => {
  const expected = {
    "unified-judicial-precedent-874-electronic-monitoring-before-prison": "/services/criminal-law",
    "criminal-court-authority-restitution-real-estate-third-party-deed-annulment": "/services/criminal-law",
    "civil-claim-checklist": "/services/legal-consultation",
    "criminal-investigation-lawyer": "/services/criminal-law",
    "contract-before-signing": "/services/contracts-and-obligations",
    "family-dispute-first-steps": "/services/family-law",
    "check-and-promissory-note-claim": "/services/claims-and-enforcement",
    "mahrieh-and-family-financial-claims": "/services/family-law",
    "appeal-against-court-judgment": "/services/legal-consultation",
    "civil-judgment-enforcement": "/services/claims-and-enforcement",
    "property-dispute-documents": "/services/property-law",
    "fraud-and-breach-of-trust-complaint": "/services/criminal-law",
  };

  for (const [slug, href] of Object.entries(expected)) {
    assert.equal(getRelatedPracticeAreaForArticle(slug)?.href, href, slug);
    assert.ok(getRelatedPracticeAreaForArticle(slug)?.label, slug);
  }
});

test("does not invent a service link for unknown article slugs", () => {
  assert.equal(getRelatedPracticeAreaForArticle("unmapped-article"), null);
  assert.equal(getRelatedPracticeAreaForArticle(null), null);
  assert.equal(getRelatedPracticeAreaForArticle(undefined), null);
});

test("exposes existing static legal guides from their matching service pages", () => {
  const propertyGuides = getRelatedArticlesForPracticeArea("property-law");
  assert.equal(propertyGuides.length, 2);
  assert.equal(propertyGuides[0].slug, "property-dispute-documents");
  assert.equal(propertyGuides[0].title, articles.find((article) => article.slug === propertyGuides[0].slug)?.title);
  assert.equal(propertyGuides[0].href, "/articles/property-dispute-documents");
  assert.ok(propertyGuides[0].excerpt);
  assert.equal(propertyGuides[1].slug, "difference-khale-yad-eviction-tasarruf-adwani");
  assert.equal(propertyGuides[1].title, articles.find((article) => article.slug === propertyGuides[1].slug)?.title);
  assert.equal(propertyGuides[1].href, "/articles/difference-khale-yad-eviction-tasarruf-adwani");
  assert.ok(propertyGuides[1].excerpt);

  for (const areaSlug of ["family-law", "criminal-law", "contracts-and-obligations", "claims-and-enforcement", "legal-consultation"]) {
    const guides = getRelatedArticlesForPracticeArea(areaSlug);
    assert.ok(guides.length > 0, `Expected related guides for ${areaSlug}`);
    assert.ok(guides.length <= 3, `Too many related guides for ${areaSlug}`);
    assert.ok(guides.every((guide) => guide.href === `/articles/${guide.slug}`));
  }
});

test("returns no related guides for unknown service slugs", () => {
  assert.deepEqual(getRelatedArticlesForPracticeArea("unknown-area"), []);
  assert.deepEqual(getRelatedArticlesForPracticeArea(null), []);
  assert.deepEqual(getRelatedArticlesForPracticeArea(""), []);
});


test("publishes the new property guide with its target keyword and legal sources", () => {
  const guide = articles.find((article) => article.slug === "difference-khale-yad-eviction-tasarruf-adwani");
  assert.ok(guide);
  assert.equal(guide.focusKeyword, "تفاوت خلع ید و تخلیه و تصرف عدوانی");
  assert.equal(guide.authorName, "سید احمد موسوی");
  assert.equal(guide.sections.length, 8);
  assert.equal(guide.sources.length, 5);
  assert.ok(guide.sections.some((section) => section.body.includes("رأی وحدت رویه شماره ۶۷۲")));
  assert.ok(guide.sections.some((section) => section.body.includes("ماده ۱۵۸ قانون آیین دادرسی مدنی")));
  assert.ok(guide.sections.some((section) => section.body.includes("قانون روابط موجر و مستأجر")));
  assert.ok(guide.sources.every((source) => source.url.startsWith("https://")));
});


test("offers a tracked private callback-intake path from every article", () => {
  const articlePage = readFileSync(new URL("../../src/app/articles/[slug]/page.js", import.meta.url), "utf8");
  assert.match(articlePage, /href="\/legal-navigator#request-follow-up"/);
  assert.match(articlePage, /شرح پرونده و مدارک در این فرم دریافت نمی‌شود/);
  const analytics = readFileSync(new URL("../../src/components/GoogleAnalytics.jsx", import.meta.url), "utf8");
  assert.match(analytics, /target\.pathname === "\/legal-navigator"/);
  assert.match(analytics, /target\.hash === "#request-follow-up"/);
});
