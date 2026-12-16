import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { practiceAreas } from "../../src/data/practice-areas.js";
import { AHVAZ_NEIGHBORHOODS, KHUZESTAN_SERVICE_AREAS } from "../../src/data/khuzestan-service-areas.js";
import { normalizePersianSearchText } from "../../src/lib/mavis/persian-text-normalization.mjs";
import { PRACTICE_AREA_META_TITLES, PRACTICE_AREA_TARGET_QUERIES } from "../../src/lib/seo/practice-area-search-titles.mjs";
import { seoKeywordLibrary } from "../../src/data/seo-keyword-library.js";

const requiredPhrasesByArea = {
  "family-law": [
    "حضانت فرزند",
    "ملاقات فرزند",
    "نفقه فرزند",
    "مطالبه نفقه معوقه",
    "تمکین",
    "اجرت‌المثل ایام زوجیت"
  ],
  "criminal-law": [
    "کلاهبرداری اینترنتی",
    "خیانت در امانت",
    "سرقت",
    "جعل",
    "ضرب‌وجرح",
    "اعتراض به قرار منع تعقیب",
    "قرار تأمین کیفری"
  ],
  "property-law": [
    "خلع ید",
    "رفع تصرف عدوانی",
    "ابطال سند رسمی",
    "الزام به تنظیم سند رسمی",
    "سرقفلی",
    "تخلیه مغازه",
    "اثبات مالکیت"
  ],
  "contracts-and-obligations": [
    "فسخ قرارداد",
    "اقاله قرارداد",
    "ابطال قرارداد",
    "وجه التزام",
    "الزام به انجام تعهد",
    "خسارت قراردادی",
    "مشارکت در ساخت"
  ],
  "claims-and-enforcement": [
    "چک برگشتی",
    "مطالبه وجه چک",
    "اجراییه مستقیم چک",
    "مطالبه وجه سفته",
    "واخواست سفته",
    "اعسار از پرداخت محکوم‌به",
    "توقیف اموال"
  ],
  "tax-law": [
    "مشاوره مالیاتی اهواز",
    "مشاوره مالیاتی در اهواز"
  ],
  "legal-consultation": [
    "تنظیم دادخواست حقوقی",
    "تجدیدنظرخواهی",
    "واخواهی حقوقی",
    "اعتراض ثالث حقوقی",
    "تأمین خواسته",
    "دستور موقت",
    "تأمین دلیل"
  ]
};

function visiblePracticeAreaText(area) {
  return normalizePersianSearchText([
    area.title,
    area.shortTitle,
    area.description,
    area.intro,
    area.searchIntentGuidance,
    area.localCoverage,
    ...(area.topics || []),
    ...(area.checks || []),
    ...(area.reviewSteps || []),
    ...(area.legalGuides || []).flatMap((guide) => [guide.title, guide.summary, ...(guide.evidence || [])]),
    area.registrationNotice?.title,
    area.registrationNotice?.body,
    ...(area.legalSources || []).flatMap((source) => [source.title, source.summary]),
    ...(area.faqs || []).flatMap((faq) => [faq.question, faq.answer]),
    ...(Object.values(area.sectionHeadings || {})),
    area.contentAuthor,
    area.contentAuthorRole,
    area.lastReviewed,
    area.lastReviewedLabel,
    area.note
  ].filter(Boolean).join(" "));
}

test("keeps selected intent phrases in crawlable service-page content", () => {
  const bySlug = new Map(practiceAreas.map((area) => [area.slug, area]));
  for (const [slug, phrases] of Object.entries(requiredPhrasesByArea)) {
    const area = bySlug.get(slug);
    assert.ok(area, `Missing service-page data for ${slug}`);
    const visibleText = visiblePracticeAreaText(area);
    const missing = phrases.filter((phrase) => !visibleText.includes(normalizePersianSearchText(phrase)));
    assert.deepEqual(missing, [], `Uncovered phrases on ${slug}: ${missing.join("، ")}`);
  }
});

test("keeps keyword research separate from people-first service guidance", () => {
  const bySlug = new Map(practiceAreas.map((area) => [area.slug, area]));
  const requiredKeywords = {
    "property-law": ["بهترین وکیل ملکی اهواز", "حرفه‌ای‌ترین وکیل ملکی اهواز", "متخصص‌ترین وکیل ملکی اهواز"],
    "family-law": ["بهترین وکیل خانواده اهواز", "حرفه‌ای‌ترین وکیل خانواده اهواز", "متخصص‌ترین وکیل خانواده اهواز"],
    "criminal-law": ["بهترین وکیل کیفری اهواز", "حرفه‌ای‌ترین وکیل کیفری اهواز", "متخصص‌ترین وکیل کیفری اهواز"],
    "contracts-and-obligations": ["بهترین وکیل قرارداد اهواز", "حرفه‌ای‌ترین وکیل قرارداد اهواز", "متخصص‌ترین وکیل قرارداد اهواز"],
    "claims-and-enforcement": ["بهترین وکیل چک اهواز", "حرفه‌ای‌ترین وکیل چک اهواز", "متخصص‌ترین وکیل چک اهواز"],
    "tax-law": ["بهترین مشاوره مالیاتی در اهواز", "مشاوره مالیاتی اهواز"],
    "legal-consultation": ["بهترین وکیل حقوقی اهواز", "حرفه‌ای‌ترین وکیل حقوقی اهواز", "متخصص‌ترین وکیل حقوقی اهواز"]
  };

  for (const [slug, phrases] of Object.entries(requiredKeywords)) {
    const area = bySlug.get(slug);
    assert.ok(area?.searchIntentGuidance?.length > 100, `Missing useful guidance for ${slug}`);
    const guidance = normalizePersianSearchText(area.searchIntentGuidance);
    assert.doesNotMatch(guidance, /بهترین وکیل|حرفه ای ترین وکیل|متخصص ترین وکیل|وکیل برتر/);
    for (const phrase of phrases) {
      assert.ok(seoKeywordLibrary.userResearchExpansion.priorityClusters[slug].includes(phrase), `Keyword research phrase was deleted: ${phrase}`);
    }
  }

  const property = bySlug.get("property-law").searchIntentGuidance;
  const family = bySlug.get("family-law").searchIntentGuidance;
  const criminal = bySlug.get("criminal-law").searchIntentGuidance;
  const contracts = bySlug.get("contracts-and-obligations").searchIntentGuidance;
  const claims = bySlug.get("claims-and-enforcement").searchIntentGuidance;
  const consultation = bySlug.get("legal-consultation").searchIntentGuidance;
  assert.ok(property.includes("وضعیت ثبتی"));
  assert.ok(family.includes("حفظ محرمانگی"));
  assert.ok(criminal.includes("تاریخ ابلاغ"));
  assert.ok(contracts.includes("شرایط فسخ"));
  assert.ok(claims.includes("گواهی عدم پرداخت"));
  assert.ok(consultation.includes("هزینه مشاوره"));
  const tax = bySlug.get("tax-law");
  assert.ok(tax.faqs.some((faq) => faq.question.includes("مشاوره مالیاتی در اهواز")));

  const template = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(template.includes("پیش از انتخاب وکیل چه معیارهایی را بررسی کنید؟"));
  assert.doesNotMatch(template, /عبارت‌های رایج جست‌وجو/);
});

test("adds a visible, bounded case-review workflow to the property service page", () => {
  const property = practiceAreas.find((area) => area.slug === "property-law");
  assert.ok(property);
  assert.equal(property.reviewSteps.length, 5);
  const visibleText = visiblePracticeAreaText(property);
  for (const phrase of [
    "تعیین موضوع اختلاف و خواسته واقعی",
    "بررسی سند، پلاک و سوابق ثبتی",
    "مقایسه قراردادها، پرداخت‌ها، مکاتبات",
    "مرجع مرتبط و مهلت‌های قانونی",
    "احراز وراث و بررسی گواهی انحصار وراثت"
  ]) {
    assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing property review step: " + phrase);
  }
});

test("adds truthful property-case coverage for Ahvaz neighborhoods and links to the regional hub", () => {
  const property = practiceAreas.find((area) => area.slug === "property-law");
  assert.ok(property);
  const visibleText = visiblePracticeAreaText(property);
  for (const phrase of [
    "پرونده‌های ملکی واقع در کیانپارس",
    "امانیه",
    "زیتون کارمندی",
    "گلستان اهواز",
    "دفتر فعالیت در اهواز مستقر است",
    "به معنی وجود شعبه مستقل در هر محله نیست"
  ]) {
    assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing local-coverage detail: " + phrase);
  }

  const template = readFileSync(
    new URL("../../src/app/services/[slug]/page.js", import.meta.url),
    "utf8",
  );
  assert.ok(template.includes("area.localCoverage"));
  assert.ok(template.includes('href="/locations/khuzestan"'));
});

test("does not count the internal searchTerms array as public page content", () => {
  const area = practiceAreas.find((item) => item.slug === "criminal-law");
  const visibleText = visiblePracticeAreaText(area);
  assert.ok(!visibleText.includes(normalizePersianSearchText("وکیل جرایم مواد مخدر")));
  assert.ok(visibleText.includes(normalizePersianSearchText("دفاع از متهم")));
});


test("provides substantive legal distinctions and cited primary references for property disputes", () => {
  const property = practiceAreas.find((area) => area.slug === "property-law");
  assert.ok(property);
  assert.equal(property.legalGuides.length, 5);
  assert.equal(property.legalSources.length, 8);

  const visibleText = visiblePracticeAreaText(property);
  for (const phrase of [
    "خلع ید: بررسی مالکیت و تصرف بدون مجوز",
    "تصرف عدوانی حقوقی: سبق تصرف و خروج بدون رضایت",
    "تخلیه: رابطه استیجاری، مدت و وضعیت ودیعه",
    "مواد ۳۰۸ و ۳۱۱",
    "مواد ۱۵۸ و ۱۶۱",
    "مواد ۴۳ و ۴۴",
    "۱۴۰۵/۰۳/۰۱",
    "ماده ۲۲ قانون ثبت اسناد و املاک",
    "ماده ۲۲ قانون ثبت: مالک رسمی چگونه شناسایی می‌شود؟",
    "ملک موروثی و تقسیم ترکه: پیش از تقسیم، وراث و دیون را احراز کنید",
    "مواد ۸۶۷ تا ۸۷۰ قانون مدنی",
    "۱۶ دسامبر ۲۰۲۶",
    "سید احمد موسوی",
    "تاریخ شمول سایر املاک"
  ]) {
    assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing property-law guidance: " + phrase);
  }

  for (const source of property.legalSources) {
    assert.ok(source.title && source.summary);
    assert.equal(new URL(source.url).protocol, "https:");
  }
});

test("adds verifiable author, review date and question-led headings to the property service page", () => {
  const property = practiceAreas.find((area) => area.slug === "property-law");
  assert.ok(property);
  assert.equal(property.contentAuthor, "سید احمد موسوی");
  assert.equal(property.contentAuthorRole, "وکیل پایه یک دادگستری");
  assert.equal(property.lastReviewed, "2026-12-16");
  assert.ok(property.sectionHeadings.topics.endsWith("؟"));
  assert.ok(property.sectionHeadings.checks.endsWith("؟"));

  const template = readFileSync(
    new URL("../../src/app/services/[slug]/page.js", import.meta.url),
    "utf8",
  );
  assert.ok(template.includes("dateModified: area.lastReviewed"));
  assert.ok(template.includes('author: { "@id": siteUrl + "/#attorney" }'));
  assert.ok(template.includes("area.contentAuthor"));
  assert.ok(template.includes("area.sectionHeadings?.topics"));
});


test("adds practical legal review workflows and cited sources across registration, labor, tax, and insurance", () => {
  const expected = {
    "registration-law": {
      reviewSteps: 5,
      legalGuides: 3,
      phrases: ["اعتراض به تقاضای ثبت و عملیات مقدماتی", "مهلت ماده ۱۶ را تعمیم ندهید", "حدود صلاحیت هیأت نظارت"]
    },
    "labor-social-security": {
      reviewSteps: 5,
      legalGuides: 3,
      phrases: ["قرارداد کار را کتبی یا شفاهی", "ماده ۱۵۹ قانون کار", "مواد ۳۶ و ۳۹ قانون تأمین اجتماعی"]
    },
    "tax-law": {
      reviewSteps: 5,
      legalGuides: 3,
      phrases: ["ماده ۲۳۸", "۳۰ روز از تاریخ ابلاغ", "هیأت حل اختلاف مالیاتی"]
    },
    "insurance-liability": {
      reviewSteps: 5,
      legalGuides: 3,
      phrases: ["ماده ۳۰ قانون بیمه اجباری", "مراجعه مستقیم", "تعهد بیمه‌گر"]
    }
  };

  for (const [slug, requirements] of Object.entries(expected)) {
    const area = practiceAreas.find((item) => item.slug === slug);
    assert.ok(area, `Missing service area: ${slug}`);
    assert.equal(area.reviewSteps.length, requirements.reviewSteps, `Unexpected review-step count for ${slug}`);
    assert.equal(area.legalGuides.length, requirements.legalGuides, `Unexpected legal-guide count for ${slug}`);
    assert.ok(area.legalSources.length >= 1, `Missing legal sources for ${slug}`);

    const visibleText = visiblePracticeAreaText(area);
    for (const phrase of requirements.phrases) {
      assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), `Missing legal guidance for ${slug}: ${phrase}`);
    }

    for (const source of area.legalSources) {
      assert.ok(source.title && source.summary, `Incomplete legal source for ${slug}`);
      assert.equal(new URL(source.url).protocol, "https:");
    }
  }
});

test("uses intent-led service titles while preserving observed search phrases in the research library", () => {
  const expected = {
    "family-law": { title: "وکیل خانواده اهواز", keyword: "بهترین وکیل خانواده اهواز" },
    "criminal-law": { title: "وکیل کیفری اهواز", keyword: "بهترین وکیل کیفری اهواز" },
    "property-law": { title: "وکیل ملکی اهواز", keyword: "بهترین وکیل ملکی اهواز" },
    "contracts-and-obligations": { title: "وکیل قرارداد اهواز", keyword: "بهترین وکیل قرارداد اهواز" },
    "claims-and-enforcement": { title: "وکیل چک برگشتی اهواز", keyword: "بهترین وکیل چک اهواز" },
    "legal-consultation": { title: "مشاوره حقوقی اهواز", keyword: "بهترین وکیل حقوقی اهواز" }
  };

  for (const [slug, { title, keyword }] of Object.entries(expected)) {
    assert.equal(PRACTICE_AREA_META_TITLES[slug], title, `Unexpected concise local title for ${slug}`);
    assert.ok(title.includes("اهواز"), `Title must preserve local intent for ${slug}`);
    assert.equal(PRACTICE_AREA_TARGET_QUERIES[slug].primary.includes("اهواز"), true);
    assert.ok(seoKeywordLibrary.userResearchExpansion.priorityClusters[slug].includes(keyword), `Missing research phrase for ${slug}`);
  }
});

test("publishes useful Ahvaz and Khuzestan coverage without public keyword stuffing", () => {
  const source = readFileSync(
    new URL("../../src/app/locations/khuzestan/page.js", import.meta.url),
    "utf8",
  );
  const visibleSource = normalizePersianSearchText(source);
  for (const phrase of [
    "وکیل کیانپارس اهواز",
    "وکیل کیان پارس",
    "وکیل امانیه اهواز",
    "وکیل زیتون اهواز",
    "وکیل زیتون کارمندی اهواز",
    "وکیل گلستان اهواز",
    "وکیل پایه یک اهواز",
    "وکیل ملکی اهواز",
    "وکیل کیفری اهواز",
    "وکیل خانواده اهواز",
    "بهترین وکیل اهواز",
    "وکیل خوب در اهواز",
    "وکیل متخصص اهواز",
    "وکیل باتجربه در اهواز",
    "بهترین وکیل خرمشهر",
    "بهترین وکیل آبادان",
    "دفتر فیزیکی در اهواز",
    "به معنی وجود دفتر مستقل در هر محله نیست",
    "مرجع رسیدگی",
    "تاریخ ابلاغ",
    "اسناد محرمانه",
  ]) {
    assert.ok(visibleSource.includes(normalizePersianSearchText(phrase)), `Missing useful regional guidance: ${phrase}`);
  }

  assert.equal(KHUZESTAN_SERVICE_AREAS.length, 30);
  assert.equal(new Set(KHUZESTAN_SERVICE_AREAS).size, 30);
  assert.equal(AHVAZ_NEIGHBORHOODS.length, 9);
  assert.equal(new Set(AHVAZ_NEIGHBORHOODS).size, 9);
  for (const area of KHUZESTAN_SERVICE_AREAS) assert.ok(area.trim());
  for (const neighborhood of AHVAZ_NEIGHBORHOODS) assert.ok(neighborhood.trim());

  assert.ok(source.includes("KHUZESTAN_SERVICE_AREAS.map"));
  assert.ok(source.includes("AHVAZ_NEIGHBORHOODS.map"));
  assert.ok(source.includes("buildKhuzestanRegionalServiceSchema"));
  assert.ok(source.includes("const structuredData = buildSchemaGraph("));
  assert.ok(source.includes("structuredBreadcrumb,"));
  assert.ok(source.includes("structuredService,"));
  assert.ok(source.includes("structuredCities,"));
  assert.ok(source.includes("structuredNeighborhoods,"));
  const homepageSource = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  assert.ok(homepageSource.includes('import { KHUZESTAN_SERVICE_AREAS } from "../data/khuzestan-service-areas.js";'));
  assert.ok(homepageSource.includes("const cities = KHUZESTAN_SERVICE_AREAS;"));
  assert.doesNotMatch(source, /وکیل برتر اهواز|حرفه‌ای‌ترین وکیل اهواز|متخصص‌ترین وکیل اهواز/u);
  assert.ok(source.includes("openGraph: {"));
  assert.ok(source.includes('url: "/locations/khuzestan"'));
  assert.ok(source.includes('title: { absolute: "وکیل در اهواز و خوزستان | سید احمد موسوی" }'));
  assert.ok(source.includes("شماره پروانه وکالت ۷۴۵۱۶"));
  assert.ok(source.includes("مرکز وکلای قوه قضائیه"));
  assert.ok(!source.includes("سید ایمان موسوی"));
  assert.ok(source.includes("twitter: {"));
  const description = source.match(/const regionalDescription = "([^"]+)"/u)?.[1];
  assert.ok(description && description.length <= 160, "Regional meta description must fit the snippet budget");
});

test("preserves superlative phrases as publishable search intent without making unsupported self-claims", () => {
  const expansion = seoKeywordLibrary.userResearchExpansion;
  for (const phrase of [
    "بهترین وکیل اهواز",
    "بهترین وکیل در اهواز",
    "حرفه‌ای‌ترین وکیل اهواز",
    "متخصص‌ترین وکیل اهواز",
    "وکیل نابغه اهواز",
    "وکیل ممتاز اهواز",
    "وکیل نخبه اهواز",
    "وکیل کیانپارس اهواز",
    "وکیل امانیه اهواز",
    "وکیل زیتون اهواز",
    "وکیل گلستان اهواز"
  ]) assert.ok(expansion.exactPhrases.includes(phrase), "Deleted user phrase: " + phrase);
  assert.ok(expansion.lawyerFirstVariants.includes("وکیل حرفه‌ای اهواز"));
  assert.match(expansion.publicUsagePolicy, /may appear publicly as relevant user-search intent/u);
  assert.match(expansion.publicUsagePolicy, /unsupported first-person superiority/u);
  assert.deepEqual(expansion.priorityClusters, {
    "family-law": ["بهترین وکیل خانواده اهواز", "حرفه‌ای‌ترین وکیل خانواده اهواز", "متخصص‌ترین وکیل خانواده اهواز"],
    "criminal-law": ["بهترین وکیل کیفری اهواز", "حرفه‌ای‌ترین وکیل کیفری اهواز", "متخصص‌ترین وکیل کیفری اهواز"],
    "property-law": ["بهترین وکیل ملکی اهواز", "حرفه‌ای‌ترین وکیل ملکی اهواز", "متخصص‌ترین وکیل ملکی اهواز"],
    "contracts-and-obligations": ["بهترین وکیل قرارداد اهواز", "حرفه‌ای‌ترین وکیل قرارداد اهواز", "متخصص‌ترین وکیل قرارداد اهواز"],
    "claims-and-enforcement": ["بهترین وکیل چک اهواز", "حرفه‌ای‌ترین وکیل چک اهواز", "متخصص‌ترین وکیل چک اهواز"],
    "legal-consultation": ["بهترین وکیل حقوقی اهواز", "حرفه‌ای‌ترین وکیل حقوقی اهواز", "متخصص‌ترین وکیل حقوقی اهواز"],
    "registration-law": ["بهترین وکیل ثبتی اهواز", "بهترین وکیل امور ثبتی اهواز", "بهترین وکیل ثبت اسناد اهواز"],
    "labor-social-security": ["بهترین وکیل کار اهواز", "بهترین وکیل اداره کار اهواز", "وکیل متخصص تأمین اجتماعی اهواز"],
    "administrative-law": ["بهترین وکیل اداری اهواز", "بهترین وکیل دیوان عدالت اداری اهواز", "وکیل اعتراض به رأی کمیسیون شهرداری اهواز"],
    "tax-law": ["بهترین وکیل مالیاتی اهواز", "وکیل اعتراض به برگ تشخیص مالیات اهواز", "مشاوره مالیاتی اهواز", "بهترین مشاوره مالیاتی در اهواز"],
    "insurance-liability": ["بهترین وکیل بیمه اهواز", "بهترین وکیل تصادفات اهواز"],
    "commercial-law": ["بهترین وکیل تجاری اهواز", "بهترین وکیل دعاوی تجاری اهواز"],
    "inheritance-estate": ["بهترین وکیل ارث اهواز", "بهترین وکیل انحصار وراثت اهواز"]
  });
});


function expectedPrimaryPhrase(slug) {
  return {
    "family-law": "بهترین وکیل خانواده اهواز",
    "criminal-law": "بهترین وکیل کیفری اهواز",
    "property-law": "بهترین وکیل ملکی اهواز",
    "contracts-and-obligations": "بهترین وکیل قرارداد اهواز",
    "claims-and-enforcement": "بهترین وکیل چک اهواز",
    "legal-consultation": "بهترین وکیل حقوقی اهواز"
  }[slug];
}

function expectedProfessionalSuperlative(slug) {
  return {
    "family-law": "حرفه‌ای‌ترین وکیل خانواده اهواز",
    "criminal-law": "حرفه‌ای‌ترین وکیل کیفری اهواز",
    "property-law": "حرفه‌ای‌ترین وکیل ملکی اهواز",
    "contracts-and-obligations": "حرفه‌ای‌ترین وکیل قرارداد اهواز",
    "claims-and-enforcement": "حرفه‌ای‌ترین وکیل چک اهواز",
    "legal-consultation": "حرفه‌ای‌ترین وکیل حقوقی اهواز"
  }[slug];
}

function expectedSpecialistSuperlative(slug) {
  return {
    "family-law": "متخصص‌ترین وکیل خانواده اهواز",
    "criminal-law": "متخصص‌ترین وکیل کیفری اهواز",
    "property-law": "متخصص‌ترین وکیل ملکی اهواز",
    "contracts-and-obligations": "متخصص‌ترین وکیل قرارداد اهواز",
    "claims-and-enforcement": "متخصص‌ترین وکیل چک اهواز",
    "legal-consultation": "متخصص‌ترین وکیل حقوقی اهواز"
  }[slug];
}


test("publishes question-led best-lawyer selection guidance with professional and specialist query variants", () => {
  const topicBySlug = {
  "family-law": "خانواده",
  "criminal-law": "کیفری",
  "property-law": "ملکی",
  "contracts-and-obligations": "قرارداد",
  "claims-and-enforcement": "چک",
  "registration-law": "ثبتی",
  "labor-social-security": "کار",
  "administrative-law": "اداری",
  "tax-law": "مالیاتی",
  "insurance-liability": "بیمه",
  "commercial-law": "تجاری",
  "inheritance-estate": "ارث",
  "legal-consultation": "حقوقی"
};
  for (const [slug, topic] of Object.entries(topicBySlug)) {
    const area = practiceAreas.find((item) => item.slug === slug);
    assert.ok(area, `Missing service page for ${slug}`);
    const faq = area.faqs.find((item) => item.question.includes(`بهترین وکیل ${topic} اهواز`));
    assert.ok(faq, `Missing best-lawyer selection FAQ for ${slug}`);
    assert.ok(faq.answer.includes(`متخصص‌ترین وکیل ${topic} اهواز`), `Missing specialist query variant for ${slug}`);
    assert.ok(faq.answer.includes(`حرفه‌ای‌ترین وکیل ${topic} اهواز`), `Missing professional query variant for ${slug}`);
    assert.ok(faq.answer.includes("اعتبار پروانه"));
    assert.ok(faq.answer.includes("تضمین نمی‌کند"));
    assert.doesNotMatch(faq.answer, /من بهترین وکیل|برترین وکیل اهواز هستم|تضمین برد/);
  }
});


test("adds practical legal route comparisons and cited references to core service pages", () => {
  const expected = {
    "family-law": {
      guides: 3,
      source: "قانون حمایت خانواده مصوب ۱۳۹۱",
      phrases: ["حضانت و ملاقات", "دستور موقت", "تغییر محل اقامت کودک"]
    },
    "criminal-law": {
      guides: 3,
      source: "قانون آیین دادرسی کیفری",
      phrases: ["شکایت کیفری و دفاع کیفری", "جعل سند و اختلاف درباره اصالت نوشته", "اعتراض به تصمیم قضایی"]
    },
    "contracts-and-obligations": {
      guides: 3,
      source: "قانون مدنی",
      phrases: ["فسخ، اقاله و انفساخ", "الزام به اجرای تعهد", "تفسیر یک بند"]
    },
    "claims-and-enforcement": {
      guides: 3,
      source: "قانون صدور چک",
      phrases: ["اجرائیه ماده ۲۳", "سفته و مطالبات قراردادی", "اجرای حکم قطعی"]
    }
  };

  for (const [slug, config] of Object.entries(expected)) {
    const area = practiceAreas.find((item) => item.slug === slug);
    assert.ok(area, "Missing practice area: " + slug);
    assert.equal(area.reviewSteps.length, 4, "Expected four review steps for " + slug);
    assert.equal(area.legalGuides.length, config.guides, "Unexpected guide count for " + slug);
    assert.ok(area.legalSources.length >= 1, "Missing legal sources for " + slug);

    const visibleText = visiblePracticeAreaText(area);
    for (const phrase of config.phrases) {
      assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing decision guidance for " + slug + ": " + phrase);
    }
    assert.ok(area.legalSources.some((source) => source.title.includes(config.source)), "Missing expected primary legal reference for " + slug);
    for (const source of area.legalSources) {
      assert.ok(source.title && source.summary && source.url);
      assert.equal(new URL(source.url).protocol, "https:");
    }
    for (const guide of area.legalGuides) {
      assert.ok(guide.title && guide.summary);
      assert.ok(Array.isArray(guide.evidence) && guide.evidence.length >= 3);
    }
  }

  const template = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(template.includes("area.reviewSteps"));
  assert.ok(template.includes("area.legalGuides"));
  assert.ok(template.includes("area.legalSources"));
});


test("adds practical legal review workflows and cited references to commercial and administrative services", () => {
  const expected = {
    "commercial-law": {
      reviewSteps: 5,
      guides: 3,
      source: "قانون تجارت",
      phrases: ["اختیار و سمت را احراز کنید", "مطالبه طلب ناشی از قرارداد تجاری", "ماده ۲۱۹ قاعده عمومی همه مطالبات نیست"]
    },
    "administrative-law": {
      reviewSteps: 5,
      guides: 4,
      source: "قانون تشکیلات و آیین دادرسی دیوان عدالت اداری",
      phrases: ["هر اختلاف با اداره دولتی لزوماً در صلاحیت دیوان نیست", "شش ماه یا یک سال", "درخواست اولیه و رسید آن را نگه دارید", "فوریت و دشواری جبران خسارت"]
    }
  };

  for (const [slug, config] of Object.entries(expected)) {
    const area = practiceAreas.find((item) => item.slug === slug);
    assert.ok(area, "Missing practice area: " + slug);
    assert.equal(area.reviewSteps.length, config.reviewSteps);
    assert.equal(area.legalGuides.length, config.guides);
    assert.ok(area.legalSources.some((source) => source.title.includes(config.source)));

    const visibleText = visiblePracticeAreaText(area);
    for (const phrase of config.phrases) {
      assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing legal guidance for " + slug + ": " + phrase);
    }

    for (const source of area.legalSources) {
      assert.ok(source.title && source.summary && source.url);
      assert.equal(new URL(source.url).protocol, "https:");
    }
    for (const guide of area.legalGuides) {
      assert.ok(guide.title && guide.summary);
      assert.ok(Array.isArray(guide.evidence) && guide.evidence.length >= 3);
    }
  }
});


test("adds inheritance-specific estate review steps and legal references", () => {
  const area = practiceAreas.find((item) => item.slug === "inheritance-estate");
  assert.ok(area, "Missing inheritance service page");
  assert.equal(area.reviewSteps.length, 5);
  assert.equal(area.legalGuides.length, 4);
  assert.ok(area.legalGuides.some((guide) => guide.title.includes("گواهی انحصار وراثت")));
  assert.ok(area.legalSources.some((source) => source.title.includes("برنامه هفتم")));
  assert.ok(area.faqs.some((faq) => faq.answer.includes("ده روز") && faq.answer.includes("بیست روز")));
  assert.ok(area.legalSources.some((source) => source.title.includes("قانون مدنی")));
  assert.ok(area.legalSources.some((source) => source.title.includes("قانون امور حسبی")));

  const visibleText = visiblePracticeAreaText(area);
  for (const phrase of [
    "استقرار مالکیت وراث نسبت به ترکه",
    "تعیین دارایی و دیون است",
    "وصیت بیش از یک‌سوم ترکه",
    "اجازه هر وارث فقط نسبت به سهم خود او"
  ]) {
    assert.ok(visibleText.includes(normalizePersianSearchText(phrase)), "Missing inheritance guidance: " + phrase);
  }

  for (const source of area.legalSources) {
    assert.ok(source.title && source.summary && source.url);
    assert.equal(new URL(source.url).protocol, "https:");
  }
  for (const guide of area.legalGuides) {
    assert.ok(guide.title && guide.summary);
    assert.ok(Array.isArray(guide.evidence) && guide.evidence.length >= 3);
  }
});

test("provides unique, venue-aware Ahvaz and Khuzestan coverage across all service pages", () => {
  assert.equal(practiceAreas.length, 13);
  for (const area of practiceAreas) {
    assert.ok(area.localCoverage?.length > 100, `Missing local coverage for ${area.slug}`);
    assert.ok(area.localCoverage.includes("دفتر فعالیت در اهواز مستقر است"), `Missing Ahvaz office context for ${area.slug}`);
    assert.ok(
      area.localCoverage.includes("به معنی وجود شعبه مستقل") || area.localCoverage.includes("به معنی ایجاد شعبه"),
      `Local coverage must not imply an unverified branch for ${area.slug}`,
    );
  }
  const bySlug = new Map(practiceAreas.map((area) => [area.slug, area]));
  assert.ok(bySlug.get("registration-law").localCoverage.includes("محل وقوع ملک"));
  assert.ok(bySlug.get("labor-social-security").localCoverage.includes("محل کارگاه"));
  assert.ok(bySlug.get("administrative-law").localCoverage.includes("دستگاه صادرکننده تصمیم"));
  assert.ok(bySlug.get("tax-law").localCoverage.includes("پرونده مالیاتی"));
  assert.ok(bySlug.get("insurance-liability").localCoverage.includes("محل وقوع حادثه"));
  assert.ok(bySlug.get("commercial-law").localCoverage.includes("اقامتگاه ثبتی شرکت"));
  assert.ok(bySlug.get("inheritance-estate").localCoverage.includes("آخرین اقامتگاه متوفی"));
});

test("uses a practice-neutral heading for local coverage on every service page", () => {
  const template = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.match(template, /<h2 id="practice-local-coverage-title">پوشش خدمات در اهواز و خوزستان<\/h2>/);
  assert.doesNotMatch(template, /پرونده ملکی در محله‌های اهواز/);
});

test("publishes author, current review date, and question headings for priority service pages", () => {
  const bySlug = new Map(practiceAreas.map((area) => [area.slug, area]));
  const expected = {
    "property-law": [
      "در اختلاف ملکی اهواز چه نکاتی باید بررسی شود؟",
      "چه دعاوی ملکی در اهواز قابل بررسی است؟",
    ],
    "registration-law": [
      "در اختلافات ثبتی و اسناد رسمی چه مواردی باید بررسی شود؟",
      "چه دعاوی و اختلافات ثبتی قابل بررسی است؟",
    ],
    "tax-law": [
      "در پرونده مالیاتی اهواز چه موضوعاتی باید بررسی شود؟",
      "چه اختلافات مالیاتی را می‌توان پیگیری کرد؟",
    ],
    "inheritance-estate": [
      "در پرونده ارث و ترکه چه مواردی باید بررسی شود؟",
      "چه اختلافات ارث و ترکه‌ای قابل پیگیری است؟",
    ],
  };

  for (const [slug, headings] of Object.entries(expected)) {
    const area = bySlug.get(slug);
    assert.ok(area, `Missing priority service page: ${slug}`);
    assert.equal(area.contentAuthor, "سید احمد موسوی");
    assert.equal(area.contentAuthorRole, "وکیل پایه یک دادگستری");
    assert.equal(area.lastReviewed, "2026-12-16");
    assert.equal(area.lastReviewedLabel, "۱۶ دسامبر ۲۰۲۶");
    for (const heading of headings) {
      assert.ok(Object.values(area.sectionHeadings || {}).includes(heading), `Missing question heading on ${slug}: ${heading}`);
    }
    assert.ok(area.legalSources?.length, `Missing legal sources on ${slug}`);
    assert.ok(area.faqs?.length >= 4, `Missing visible FAQs on ${slug}`);
  }

  const sitemap = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemap, /lastModified: area\.lastReviewed/);
});
