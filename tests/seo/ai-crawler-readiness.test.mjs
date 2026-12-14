import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HTML_LIMITED_BOT_USER_AGENT } from "../../src/lib/seo/html-limited-bots.mjs";
import { practiceAreas } from "../../src/data/practice-areas.js";
import { KHUZESTAN_SERVICE_AREAS } from "../../src/data/khuzestan-service-areas.js";
import { articles } from "../../src/data/articles.js";
import { getArticleSearchMetadata } from "../../src/lib/mavis/article-search-metadata.mjs";
import { mapPublishedEditorialRecord } from "../../src/lib/mavis/editorial-content-core.mjs";
import { buildFaqPageSchema, buildPracticeAreaServiceSchema, buildSchemaGraph } from "../../src/lib/seo/structured-content-schema.mjs";

const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8");
const robots = readFileSync(new URL("../../src/app/robots.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
const servicePage = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
const layout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");
const officeLocation = readFileSync(new URL("../../src/components/OfficeLocationPublic.jsx", import.meta.url), "utf8");
const homepageOfficeData = readFileSync(new URL("../../src/components/HomepageOfficeData.jsx", import.meta.url), "utf8");
const officeLocationData = readFileSync(new URL("../../src/lib/public-office-location.js", import.meta.url), "utf8");
const officeLocationApi = readFileSync(new URL("../../src/app/api/office-location/route.js", import.meta.url), "utf8");
const loading = readFileSync(new URL("../../src/app/loading.js", import.meta.url), "utf8");

test("provides non-empty title and description for every legacy article", () => {
  assert.ok(articles.length >= 10);
  for (const article of articles) {
    const metadata = getArticleSearchMetadata(article);
    assert.ok(metadata.title.trim(), `Missing title for ${article.slug}`);
    assert.ok(metadata.description.trim(), `Missing description for ${article.slug}`);
  }
});

test("keeps all published service descriptions within the search snippet length target", () => {
  assert.equal(practiceAreas.length, 13);
  for (const area of practiceAreas) {
    assert.ok(area.description.trim(), "Missing description for " + area.slug);
    assert.ok(area.description.length <= 160, "Description too long for " + area.slug + ": " + area.description.length);
  }
});

test("preserves CMS SEO metadata when mapping a published immutable snapshot", () => {
  const article = mapPublishedEditorialRecord({
    status: "published",
    slug: "cms-article",
    published_at: "2026-11-25T00:00:00.000Z",
    is_indexable: true,
    published_content: {
      title: "عنوان مقاله",
      seo_title: "عنوان جست‌وجوی مقاله",
      seo_description: "توضیحات مستقل و دقیق مقاله برای نتایج جست‌وجو.",
      excerpt: "خلاصه مقاله",
      intro: "مقدمه مقاله",
      sections: [],
      checklist: [],
      sources: [],
    },
  });
  const metadata = getArticleSearchMetadata(article);
  assert.equal(metadata.title, "عنوان جست‌وجوی مقاله");
  assert.equal(metadata.description, "توضیحات مستقل و دقیق مقاله برای نتایج جست‌وجو.");
});

test("keeps Next.js 16.4.6 built-in HTML-limited bot coverage", () => {
  for (const agent of [
    "Googlebot",
    "Google-InspectionTool",
    "AdsBot-Google",
    "Bingbot",
    "Chrome-Lighthouse",
    "Twitterbot",
    "facebookexternalhit",
    "Slackbot",
  ]) assert.match(agent, HTML_LIMITED_BOT_USER_AGENT);
});

test("resolves metadata in the initial HTML for allowed AI search crawlers and generic audit crawlers", () => {
  for (const agent of [
    "OAI-SearchBot",
    "Claude-SearchBot",
    "PerplexityBot",
    "ChatGPT-User",
    "Claude-User",
    "Perplexity-User",
    "Firecrawl/1.0",
    "ExampleCrawler/1.0",
    "ExampleBot/1.0",
  ]) assert.match(agent, HTML_LIMITED_BOT_USER_AGENT);
});

test("keeps model-training crawlers blocked and private paths disallowed", () => {
  assert.match(robots, /\["GPTBot",\s*"ClaudeBot",\s*"Google-Extended"\]/);
  assert.match(robots, /privatePaths\s*=\s*\["\/admin",\s*"\/api"\]/);
});

test("renders the public office identity as server HTML without a client fetch", () => {
  assert.doesNotMatch(officeLocation, /^["']use client["'];/);
  assert.doesNotMatch(officeLocation, /useState|useEffect|fetch\(/);
  assert.match(officeLocation, /<strong>\{location\.office_name/);
  assert.match(home, /<Suspense fallback=\{<OfficeLocationPublic initialLocation=/);
  assert.match(home, /city: "اهواز", province: "خوزستان"/);
  assert.match(homepageOfficeData, /<OfficeLocationPublic initialLocation=\{displayLocation\} \/>/);
  assert.match(homepageOfficeData, /normalizePublicOfficeName\(officeLocation\.office_name\)/);
});

test("keeps private street address, exact coordinates and map URLs out of every public location path", () => {
  assert.ok(officeLocationData.includes("office_name,city,province,is_location_public"));
  assert.ok(officeLocationData.includes("office_name,city,province,phone,is_location_public"));
  assert.ok(!/address|latitude|longitude|map_url/i.test(officeLocationData));
  assert.ok(!home.includes("address: normalizedOfficeLocation.address"));
  assert.ok(!home.includes("latitude: normalizedOfficeLocation.latitude"));
  assert.ok(!home.includes("longitude: normalizedOfficeLocation.longitude"));
  assert.ok(!home.includes("map_url: normalizedOfficeLocation.map_url"));
  assert.ok(!officeLocation.includes("location.address"));
  assert.ok(!officeLocation.includes("location.latitude"));
  assert.ok(!officeLocation.includes("location.longitude"));
  assert.ok(!officeLocation.includes("location.map_url"));
  assert.ok(officeLocation.includes("maps/search/?api=1&query="));
  assert.ok(officeLocationApi.includes("getPublicOfficeLocation()"));
  assert.ok(!/address|latitude|longitude|map_url/i.test(officeLocationApi));
});


test("describes only public, canonical site resources in llms.txt", () => {
  assert.ok(llms.startsWith("# وکیل سید احمد موسوی"));
  assert.ok(llms.includes("[وکیل سید احمد موسوی؛ وکیل پایه یک دادگستری در اهواز و خوزستان]"));
  assert.doesNotMatch(llms, /^# خدمات حقوقی سید احمد موسوی/m);
  for (const path of [
    "https://vakilahmadmousavi.ir/",
    "https://vakilahmadmousavi.ir/about",
    "https://vakilahmadmousavi.ir/services",
    "https://vakilahmadmousavi.ir/legal-navigator",
    "https://vakilahmadmousavi.ir/services/administrative-law",
    "https://vakilahmadmousavi.ir/locations/khuzestan",
    "https://vakilahmadmousavi.ir/sitemap.xml",
  ]) assert.ok(llms.includes(path), `Missing ${path}`);
  assert.doesNotMatch(llms, /\/admin(?:\/|$)|\/api\/|supabase\.co|\+989\d{10}/i);
  assert.match(llms, /نشانی خیابانی دفتر عمداً/);
  assert.doesNotMatch(llms, /دفتر در اهواز، محدوده امانیه/);
  for (const area of KHUZESTAN_SERVICE_AREAS) {
    assert.ok(llms.includes(area), `Missing Khuzestan area from llms.txt: ${area}`);
  }
  for (const neighborhoodQuery of ["وکیل کیانپارس اهواز", "وکیل امانیه اهواز", "وکیل زیتون اهواز", "وکیل زیتون کارمندی اهواز", "وکیل گلستان اهواز"]) {
    assert.ok(llms.includes(neighborhoodQuery), `Missing local search phrase ${neighborhoodQuery}`);
  }
  assert.match(llms, /به معنی وجود دفتر یا شعبه در این محله‌ها نیستند/);
  for (const title of [
    "وکیل خانواده در اهواز و خوزستان بررسی موردی و مستند",
    "وکیل کیفری در اهواز و خوزستان بررسی موردی و مستند",
    "وکیل ملکی در اهواز و خوزستان بررسی موردی و مستند",
    "وکیل قرارداد در اهواز و خوزستان بررسی موردی و مستند",
    "وکیل چک و مطالبه وجه در اهواز بررسی موردی و مستند",
    "مشاوره حقوقی در اهواز و خوزستان بررسی موردی و مستند",
  ]) assert.ok(llms.includes("[" + title + "]"), `Missing service title ${title}`);
  for (const serviceName of [
    "حقوق خانواده در اهواز و خوزستان",
    "دعاوی کیفری در اهواز و خوزستان",
    "دعاوی ملکی در اهواز و خوزستان",
    "دعاوی ثبتی و اسناد رسمی در اهواز و خوزستان",
    "قراردادها و تعهدات",
    "مطالبات و اجرای احکام",
    "مشاوره و بررسی اولیه پرونده",
    "دعاوی کار و تأمین اجتماعی در اهواز و خوزستان",
    "دعاوی اداری و دیوان عدالت اداری در اهواز و خوزستان",
    "دعاوی و اختلافات مالیاتی در اهواز و خوزستان",
    "دعاوی بیمه، تصادف و مطالبه خسارت در اهواز و خوزستان",
    "دعاوی تجاری و اختلافات شرکت‌ها در اهواز و خوزستان",
    "دعاوی ارث، ترکه و امور حسبی در اهواز و خوزستان",
  ]) assert.ok(llms.includes(serviceName), `Missing exact service name ${serviceName}`);
});

test("uses a Service schema without inventing a public office address", () => {
  assert.match(home, /"@type": "Service"/);
  assert.doesNotMatch(home, /"@type": "LegalService"|"@type": "LocalBusiness"/);
});

test("builds a page-specific Service entity without inventing a public office address", () => {
  const schema = buildPracticeAreaServiceSchema("https://vakilahmadmousavi.ir", {
    slug: "property-law",
    title: "دعاوی ملکی و ثبتی",
    description: "بررسی اختلافات مالکیت و اسناد ملکی در اهواز و خوزستان.",
  });

  assert.equal(schema["@type"], "Service");
  assert.equal(schema.url, "https://vakilahmadmousavi.ir/services/property-law");
  assert.equal(schema.provider["@id"], "https://vakilahmadmousavi.ir/#attorney");
  assert.deepEqual(schema.areaServed.map((area) => area.name), [...KHUZESTAN_SERVICE_AREAS, "استان خوزستان"]);
  assert.equal("address" in schema, false);
  assert.equal("geo" in schema, false);
  assert.equal(buildPracticeAreaServiceSchema("not-a-url", {}), null);
});

test("FAQPage schema mirrors visible array and object FAQs and rejects empty data", () => {
  const schema = buildFaqPageSchema("https://vakilahmadmousavi.ir/", [
    ["پرسش نخست؟", "پاسخ نخست."],
    { question: "پرسش دوم؟", answer: "پاسخ دوم." },
    { question: "", answer: "پاسخ نامعتبر." },
  ]);

  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema.mainEntity.length, 2);
  assert.equal(schema.mainEntity[0].acceptedAnswer.text, "پاسخ نخست.");
  assert.equal(schema.mainEntity[1].name, "پرسش دوم؟");
  assert.equal(buildFaqPageSchema("https://vakilahmadmousavi.ir/", []), null);
  assert.equal(buildFaqPageSchema("not-a-url", [["پرسش؟", "پاسخ"]]), null);
});

test("renders service and FAQ structured data on pages with visible matching content", () => {
  assert.match(home, /buildFaqPageSchema\(siteUrl, faqs\)/);
  assert.match(homepageOfficeData, /normalizePublicOfficeName\(officeLocation\.office_name\)/);
  assert.match(homepageOfficeData, /const officeSchema = buildLegalServiceSchema\(/);
  assert.ok(homepageOfficeData.includes("phone: getOfficePhoneLabels(normalizedLocation)[0] || null"));
  assert.match(home, /<Suspense fallback=\{<OfficeLocationPublic initialLocation=/);
  assert.match(home, /city: "اهواز", province: "خوزستان"/);
  assert.match(homepageOfficeData, /<OfficeLocationPublic initialLocation=\{displayLocation\} \/>/);
  assert.match(home, /buildSchemaGraph\(structuredSite, faqSchema\)/);
  assert.doesNotMatch(home, /getOfficeLocationForStructuredData\(\)/);
  assert.equal((home.match(/<JsonLd data=/g) || []).length, 1);
  assert.match(servicePage, /buildPracticeAreaServiceSchema\(siteUrl, area\)/);
  assert.match(servicePage, /buildFaqPageSchema\(pageUrl, area\.faqs\)/);
  assert.match(servicePage, /const pageSchema = pageUrl && area\.lastReviewed/);
  assert.match(servicePage, /dateModified: area\.lastReviewed/);
  assert.match(servicePage, /buildSchemaGraph\(structuredBreadcrumb, serviceSchema, faqSchema, pageSchema\)/);
  assert.equal((servicePage.match(/<JsonLd data=/g) || []).length, 1);
});

test("uses a public contact number that is visible in the initial HTML for LegalService", () => {
  assert.ok(home.includes("const officePhoneLinks = officePhoneLabels.map"));
  assert.ok(home.includes("<HomepageOfficePhoneLinks />"));
  assert.ok(homepageOfficeData.includes("<b dir=\"ltr\">{label}</b>"));
  assert.ok(homepageOfficeData.includes("phone: getOfficePhoneLabels(normalizedLocation)[0] || null"));
});

test("uses the canonical attorney brand consistently in root and Open Graph metadata", () => {
  assert.match(layout, /applicationName: "وکیل سید احمد موسوی"/);
  assert.match(layout, /siteName: "وکیل سید احمد موسوی"/);
  assert.match(layout, /default: "وکیل سید احمد موسوی/);
  assert.match(home, /name: "وکیل سید احمد موسوی"/);
  assert.ok(layout.includes('types: { "text/plain": "/llms.txt" }'));
});

test("combines multiple JSON-LD entities into one parser-friendly schema graph", () => {
  const graph = buildSchemaGraph(
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [],
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "دعاوی ملکی و ثبتی",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [],
    },
  );

  assert.equal(graph["@context"], "https://schema.org");
  assert.deepEqual(graph["@graph"].map((entity) => entity["@type"]), [
    "BreadcrumbList",
    "Service",
    "FAQPage",
  ]);
  assert.ok(graph["@graph"].every((entity) => !("@context" in entity)));
  assert.equal(buildSchemaGraph(null, undefined), null);
});

test("keeps the shared route loading fallback descriptive for non-rendering crawlers", () => {
  assert.match(loading, /وکیل سید احمد موسوی، وب‌سایت رسمی معرفی خدمات حقوقی وکیل پایه یک دادگستری در اهواز و خوزستان است/);
  assert.match(loading, /route-loading-mark" aria-hidden="true"/);
  assert.match(loading, /امکان ثبت درخواست اولیه از سراسر ایران/);
  assert.doesNotMatch(loading, /<small>در حال بارگذاری صفحه/);
});
