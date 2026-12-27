import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { getArticleSearchMetadata, getArticleSearchMetadataBySlug } from "../../src/lib/mavis/article-search-metadata.mjs";

test("uses the reviewed short metadata for the long criminal-property article", () => {
  const result = getArticleSearchMetadata({
    slug: "criminal-court-authority-restitution-real-estate-third-party-deed-annulment",
    title: "A deliberately long article title",
    seoTitle: "A deliberately long SEO title",
    seoDescription: "A deliberately long SEO description",
    excerpt: "Fallback excerpt",
  });

  assert.equal(
    result.title,
    "رد مال غیرمنقول به ثالث؛ اختیار دادگاه کیفری",
  );
  assert.equal(
    result.description,
    "بررسی اختلاف رویه درباره رد مال غیرمنقول منتقل‌شده به ثالث با سند رسمی و حدود اختیار دادگاه کیفری در رسیدگی به ابطال سند.",
  );
});

test("preserves existing CMS SEO metadata for all other articles", () => {
  const result = getArticleSearchMetadata({
    slug: "another-article",
    title: "Visible article title",
    metaTitle: "Legacy metadata title",
    seoTitle: "CMS SEO title",
    seoDescription: "CMS SEO description",
    excerpt: "Fallback excerpt",
  });

  assert.deepEqual(result, {
    title: "CMS SEO title",
    description: "CMS SEO description",
  });
});

test("falls back to legacy title and excerpt when CMS SEO fields are absent", () => {
  const result = getArticleSearchMetadata({
    slug: "legacy-article",
    title: "Legacy article title",
    excerpt: "Legacy article excerpt",
  });

  assert.deepEqual(result, {
    title: "Legacy article title",
    description: "Legacy article excerpt",
  });
});

test("uses the article introduction when an excerpt is absent", () => {
  const result = getArticleSearchMetadata({
    slug: "article-without-excerpt",
    title: "عنوان مقاله",
    intro: "این مقدمه توضیح مشخصی درباره موضوع و مسیر حقوقی مقاله ارائه می‌کند.",
  });

  assert.equal(
    result.description,
    "این مقدمه توضیح مشخصی درباره موضوع و مسیر حقوقی مقاله ارائه می‌کند.",
  );
});

test("blank CMS SEO fields fall back to the article's editorial metadata", () => {
  const result = getArticleSearchMetadata({
    slug: "cms-article",
    seoTitle: "   ",
    metaTitle: "عنوان جایگزین",
    seoDescription: "  ",
    excerpt: "خلاصه قابل استفاده برای توضیحات موتور جست‌وجو.",
    intro: "مقدمه مقاله",
  });

  assert.deepEqual(result, {
    title: "عنوان جایگزین",
    description: "خلاصه قابل استفاده برای توضیحات موتور جست‌وجو.",
  });
});

test("all static public articles have non-empty search metadata", async () => {
  const { articles } = await import("../../src/data/articles.js");
  assert.equal(articles.length, 12);
  assert.ok(articles.some((article) => article.slug === "inheritance-certificate-and-estate-division-1405"));

  for (const article of articles) {
    const result = getArticleSearchMetadata(article);
    assert.ok(result.title.trim(), article.slug + " title");
    assert.ok(result.description.trim(), article.slug + " description");
  }
});

test("returns safe non-empty defaults for invalid input", () => {
  assert.deepEqual(getArticleSearchMetadata(null), {
    title: "مقاله حقوقی",
    description: "راهنمای حقوقی بر پایه قوانین ایران.",
  });
});


test("provides early canonical search metadata for legacy public articles", () => {
  const expected = {
    "inheritance-certificate-and-estate-division-1405": {
      title: "گواهی انحصار وراثت ۱۴۰۵؛ مراحل و مهلت اعتراض",
      description: "از صدور خودکار گواهی توسط ثبت احوال تا مهلت اعتراض، تحریر ترکه و تفاوت گواهی با تقسیم اموال؛ مقررات جاری را بشناسید.",
    },
    "civil-claim-checklist": {
      title: "پیش از طرح دعوای حقوقی چه آماده کنیم؟",
      description: "از روشن کردن خواسته تا مرتب‌سازی اسناد؛ چک‌لیستی کاربردی برای اینکه پیش از مراجعه به مرجع قضایی، تصویر منظم‌تری از اختلاف خود داشته باشید.",
    },
    "criminal-investigation-lawyer": {
      title: "احضاریه دادسرا؛ حقوق و نکات مهم",
      description: "احضاریه را دقیق بخوانید، موضوع اتهام و زمان حضور را بررسی کنید و پیش از بیان مطالب مهم، از حقوق قانونی خود آگاه شوید.",
    },
    "contract-before-signing": {
      title: "بررسی قرارداد پیش از امضا؛ بندهای مهم",
      description: "موضوع قرارداد، تعهدات، زمان اجرا، مبلغ، ضمانت اجرا و شیوه حل اختلاف؛ نکاتی که بهتر است پیش از امضا روشن باشند.",
    },
  };

  for (const [slug, metadata] of Object.entries(expected)) {
    assert.deepEqual(getArticleSearchMetadataBySlug(slug), metadata);
    assert.deepEqual(getArticleSearchMetadata({ slug, title: "CMS title", excerpt: "CMS excerpt" }), metadata);
  }

  assert.equal(getArticleSearchMetadataBySlug("unknown-article"), null);
});


test("returns reviewed metadata before the dynamic CMS lookup for legacy article routes", () => {
  const page = readFileSync(new URL("../../src/app/articles/[slug]/page.js", import.meta.url), "utf8");
  const metadataLookup = page.indexOf("const staticMetadata = getArticleSearchMetadataBySlug(slug);");
  const cmsLookup = page.indexOf("const article = await getPublicArticleBySlug(slug);", metadataLookup);

  assert.notEqual(metadataLookup, -1);
  assert.ok(cmsLookup > metadataLookup);
  assert.match(
    page.slice(metadataLookup, cmsLookup),
    /if \(staticMetadata\) return buildArticlePageMetadata\(slug, staticMetadata\)/,
  );
});
