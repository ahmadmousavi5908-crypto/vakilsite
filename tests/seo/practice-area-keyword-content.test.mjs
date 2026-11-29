import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { practiceAreas } from "../../src/data/practice-areas.js";
import { normalizePersianSearchText } from "../../src/lib/mavis/persian-text-normalization.mjs";
import { PRACTICE_AREA_META_TITLES, PRACTICE_AREA_KEYWORDS } from "../../src/lib/seo/practice-area-search-titles.mjs";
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

test("covers best-lawyer search intent with neutral selection guidance across existing service pages", () => {
  const bySlug = new Map(practiceAreas.map((area) => [area.slug, area]));
  const property = visiblePracticeAreaText(bySlug.get("property-law"));
  const family = visiblePracticeAreaText(bySlug.get("family-law"));
  const criminal = visiblePracticeAreaText(bySlug.get("criminal-law"));
  const contracts = visiblePracticeAreaText(bySlug.get("contracts-and-obligations"));
  const claims = visiblePracticeAreaText(bySlug.get("claims-and-enforcement"));
  const consultation = visiblePracticeAreaText(bySlug.get("legal-consultation"));

  assert.ok(property.includes(normalizePersianSearchText("بهترین وکیل ملکی اهواز")));
  assert.ok(family.includes(normalizePersianSearchText("بهترین وکیل خانواده اهواز")));
  assert.ok(criminal.includes(normalizePersianSearchText("بهترین وکیل کیفری اهواز")));
  assert.ok(contracts.includes(normalizePersianSearchText("بهترین وکیل قرارداد اهواز")));
  assert.ok(claims.includes(normalizePersianSearchText("بهترین وکیل چک برگشتی اهواز")));
  for (const [area, phrase] of [
    [property, "وکیل حرفه‌ای ملکی اهواز"],
    [family, "وکیل متخصص خانواده اهواز"],
    [criminal, "وکیل باتجربه کیفری اهواز"],
    [contracts, "وکیل برتر قرارداد اهواز"],
    [claims, "وکیل متخصص چک و سفته اهواز"]
  ]) assert.ok(area.includes(normalizePersianSearchText(phrase)), `Missing public lawyer-first modifier: ${phrase}`);
  assert.ok(property.includes(normalizePersianSearchText("متخصص‌ترین وکیل ملکی اهواز")));
  for (const content of [property, family, criminal]) {
    assert.ok(content.includes(normalizePersianSearchText("اعتبار پروانه")));
    assert.ok(content.includes(normalizePersianSearchText("پرهیز از تضمین نتیجه")));
  }
  for (const content of [contracts, claims]) {
    assert.ok(content.includes(normalizePersianSearchText("تناسب تجربه قابل‌اثبات")));
    assert.ok(content.includes(normalizePersianSearchText("پرهیز از وعده نتیجه")));
  }
  assert.ok(family.includes(normalizePersianSearchText("حفظ محرمانگی")));
  assert.ok(property.includes(normalizePersianSearchText("پرهیز از تضمین نتیجه")));

  const preservedPriorPhrases = [
    [family, "وکیل معتبر خانواده اهواز"],
    [criminal, "وکیل مجرب کیفری اهواز"],
    [contracts, "وکیل حرفه‌ای قرارداد اهواز"],
    [contracts, "وکیل باتجربه قرارداد اهواز"],
    [claims, "وکیل حرفه‌ای چک اهواز"],
    [claims, "وکیل باتجربه وصول مطالبات اهواز"],
    [claims, "وکیل برتر چک اهواز"],
    [consultation, "وکیل حرفه‌ای اهواز"],
    [consultation, "وکیل متخصص اهواز"],
    [consultation, "وکیل باتجربه اهواز"],
    [consultation, "وکیل برتر اهواز"],
    [consultation, "وکیل معتبر اهواز"],
    [consultation, "بهترین وکیل اهواز"],
    [consultation, "حرفه‌ای‌ترین وکیل اهواز"],
    [consultation, "متخصص‌ترین وکیل اهواز"]
  ];
  for (const [area, phrase] of preservedPriorPhrases) {
    assert.ok(area.includes(normalizePersianSearchText(phrase)), "Previously published phrase was removed: " + phrase);
  }
});

test("adds a visible, bounded case-review workflow to the property service page", () => {
  const property = practiceAreas.find((area) => area.slug === "property-law");
  assert.ok(property);
  assert.equal(property.reviewSteps.length, 4);
  const visibleText = visiblePracticeAreaText(property);
  for (const phrase of [
    "تعیین موضوع اختلاف و خواسته واقعی",
    "بررسی سند، پلاک و سوابق ثبتی",
    "مقایسه قراردادها، پرداخت‌ها، مکاتبات",
    "مرجع مرتبط و مهلت‌های قانونی"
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
  assert.equal(property.legalGuides.length, 4);
  assert.equal(property.legalSources.length, 7);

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
    "۲۶ نوامبر ۲۰۲۶",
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
  assert.equal(property.lastReviewed, "2026-11-26");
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


test("keeps service titles neutral while preserving best-lawyer phrases in page keywords", () => {
  const expected = {
    "family-law": { title: "بهترین وکیل خانواده اهواز؛ راهنمای انتخاب", keyword: "بهترین وکیل خانواده اهواز" },
    "criminal-law": { title: "بهترین وکیل کیفری اهواز؛ راهنمای انتخاب", keyword: "بهترین وکیل کیفری اهواز" },
    "property-law": { title: "بهترین وکیل ملکی اهواز؛ راهنمای انتخاب", keyword: "بهترین وکیل ملکی اهواز" },
    "contracts-and-obligations": { title: "بهترین وکیل قرارداد اهواز؛ راهنمای انتخاب", keyword: "بهترین وکیل قرارداد اهواز" },
    "claims-and-enforcement": { title: "بهترین وکیل چک اهواز؛ راهنمای انتخاب", keyword: "بهترین وکیل چک و مطالبه وجه اهواز" },
    "legal-consultation": { title: "بهترین وکیل حقوقی اهواز؛ راهنمای انتخاب", keyword: "مشاوره حقوقی اهواز" }
  };

  for (const [slug, { title, keyword }] of Object.entries(expected)) {
    assert.equal(PRACTICE_AREA_META_TITLES[slug], title, `Unexpected neutral title for ${slug}`);
    assert.ok(title.startsWith("بهترین وکیل "), `Title must lead with the primary best-lawyer phrase for ${slug}`);
    assert.ok(title.includes("راهنمای انتخاب"), `Best-lawyer wording must remain selection guidance for ${slug}`);
    assert.ok(PRACTICE_AREA_KEYWORDS[slug].includes(keyword), `Missing page keyword for ${slug}`);
    assert.deepEqual(PRACTICE_AREA_KEYWORDS[slug].slice(0, 3), [
      expectedPrimaryPhrase(slug),
      expectedProfessionalSuperlative(slug),
      expectedSpecialistSuperlative(slug)
    ]);
  }
});

test("publishes Ahvaz neighborhood and Khuzestan city coverage as visible regional guidance", () => {
  const source = readFileSync(
    new URL("../../src/app/locations/khuzestan/page.js", import.meta.url),
    "utf8",
  );
  const visibleSource = normalizePersianSearchText(source);
  for (const phrase of [
    "وکیل کیانپارس اهواز",
    "وکیل کیان پارس",
    "وکیل امانیه",
    "وکیل زیتون",
    "وکیل زیتون کارمندی",
    "وکیل گلستان",
    "بهترین وکیل اهواز",
    "وکیل خوب در اهواز",
    "وکیل حرفه‌ای اهواز",
    "وکیل متخصص اهواز",
    "وکیل برتر اهواز",
    "حرفه‌ای‌ترین وکیل اهواز",
    "متخصص‌ترین وکیل اهواز",
    "وکیل باتجربه در اهواز",
    "بهترین وکیل خرمشهر",
    "بهترین وکیل آبادان",
    "آبادان",
    "خرمشهر",
    "دزفول",
    "شوشتر",
    "ماهشهر",
    "دفتر مستقل در هر محله نیست"
  ]) {
    assert.ok(visibleSource.includes(normalizePersianSearchText(phrase)), `Missing regional search coverage: ${phrase}`);
  }
  assert.ok(source.includes("openGraph: {"));
  assert.ok(source.includes('url: "/locations/khuzestan"'));
  assert.ok(source.includes('title: "وکیل در اهواز و خوزستان | سید احمد موسوی، وکیل پایه یک"'));
  assert.ok(source.includes('title: { absolute: "وکیل در اهواز و خوزستان | سید احمد موسوی" }'));
  assert.ok(source.includes("شماره پروانه وکالت ۷۴۵۱۶"));
  assert.ok(source.includes("مرکز وکلای قوه قضائیه"));
  assert.ok(!source.includes("سید ایمان موسوی"));
  assert.ok(source.includes("twitter: {"));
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
    "tax-law": ["بهترین وکیل مالیاتی اهواز", "وکیل اعتراض به برگ تشخیص مالیات اهواز"],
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
