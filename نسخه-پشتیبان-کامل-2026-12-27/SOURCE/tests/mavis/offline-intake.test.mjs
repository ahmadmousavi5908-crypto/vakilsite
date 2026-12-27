import test from "node:test";
import assert from "node:assert/strict";
import {
  buildIntakeMessage,
  classifyIntake,
  detectIntakeTopic,
  getReviewChecklist,
  getRoleOptions,
  getStageOptions,
  getTopicQuestions,
  normalizeDigits,
  validateIntake,
} from "../../public/mavis-offline/intake-core.mjs";

const valid = {
  fullName: "آزمون کاربر",
  phone: "۰۹۱۲۳۴۵۶۷۸۹",
  city: "اهواز",
  topic: "cheque",
  role: "دارنده چک یا سفته",
  stage: "گواهی عدم پرداخت یا واخواست دریافت شده",
  urgency: "دارای مهلت یا جلسه نزدیک",
  contactWindow: "حداکثر ۳ روز آینده",
  urgentSignal: "جلسه یا مهلت در ۷۲ ساعت آینده",
  deadline: "۱۴۰۵/۰۸/۲۵ جلسه رسیدگی",
  reference: "شعبه ۲",
  summary: "یک فقره چک در سررسید پرداخت نشده و گواهی عدم پرداخت دریافت شده است.",
  goal: "بررسی راهکار قانونی برای مطالبه وجه",
  caseConsent: true,
  thirdPartyNotice: true,
  marketingConsent: false,
  documents: ["تصویر چک یا سفته", "گواهی عدم پرداخت"],
  topicDetails: { "نوع سند": "چک صیادی" },
};


test("detects common legal topics without inventing a topic for generic text", () => {
  assert.equal(detectIntakeTopic("طلاق و مهریه"), "family");
  assert.equal(detectIntakeTopic("چک برگشتی و گواهی عدم پرداخت"), "cheque");
  assert.equal(detectIntakeTopic("قرارداد اجاره و تخلیه ملک"), "property");
  assert.equal(detectIntakeTopic("فسخ قرارداد پیمانکاری"), "contract");
  assert.equal(detectIntakeTopic("کلاهبرداری اینترنتی و فیشینگ"), "criminal");
  assert.equal(detectIntakeTopic("حقوق معوقه و بیمه تأمین اجتماعی"), "labor");
  assert.equal(detectIntakeTopic("اعتراض به تصمیم شهرداری در دیوان عدالت"), "administrative");
  assert.equal(detectIntakeTopic("سلام، وقت بخیر"), null);
});

test("normalizes Persian and Arabic digits before validating contact numbers", () => {
  assert.equal(normalizeDigits("۰۹۱۲٣٤"), "091234");
  assert.deepEqual(validateIntake(valid), []);
});

test("builds role and stage choices from the selected legal topic", () => {
  assert.ok(getRoleOptions("property").includes("مستأجر"));
  assert.ok(getRoleOptions("criminal").includes("متهم"));
  assert.ok(getStageOptions("cheque").includes("گواهی عدم پرداخت یا واخواست دریافت شده"));
  assert.deepEqual(getRoleOptions(""), []);
  assert.deepEqual(getStageOptions(""), []);
});

test("asks follow-up questions conditionally for topic, role and procedural stage", () => {
  const questions = getTopicQuestions("property", "مستأجر", "رسیدگی در دادگاه");
  const labels = questions.map((question) => question.label);
  assert.ok(labels.includes("تاریخ و مدت اجاره"));
  assert.ok(labels.includes("وضعیت اجاره یا تخلیه"));
  assert.ok(labels.includes("مرجع و شعبه فعلی"));
  assert.equal(new Set(labels).size, labels.length);
  assert.ok(questions.some((question) => question.required));
});

test("requires separate case-review and third-party awareness consent while marketing remains optional", () => {
  assert.ok(validateIntake({ ...valid, caseConsent: false }).some((error) => error.includes("رضایت بررسی")));
  assert.ok(validateIntake({ ...valid, thirdPartyNotice: false }).some((error) => error.includes("اشخاص ثالث")));
  assert.deepEqual(validateIntake({ ...valid, marketingConsent: false }), []);
});

test("rejects invalid phone numbers and underspecified narratives", () => {
  assert.ok(validateIntake({ ...valid, phone: "123" }).some((error) => error.includes("شماره همراه")));
  assert.ok(validateIntake({ ...valid, summary: "کوتاه" }).some((error) => error.includes("شرح موضوع")));
});

test("classifies only self-reported urgency and never calculates legal deadlines", () => {
  assert.equal(classifyIntake(valid).code, "urgent");
  assert.equal(classifyIntake({ ...valid, urgency: "عادی", contactWindow: "بدون فوریت خاص", urgentSignal: "هیچ‌کدام" }).code, "standard");
  assert.equal(classifyIntake({ ...valid, urgency: "نیازمند بررسی زودهنگام", contactWindow: "حداکثر ۳ روز آینده", urgentSignal: "هیچ‌کدام" }).code, "early");
});

test("returns missing review items without blocking a locally prepared intake", () => {
  const checklist = getReviewChecklist({
    ...valid,
    deadline: "",
    reference: "",
    documents: [],
    topicDetails: {},
  });
  assert.ok(checklist.missing.length >= 3);
  assert.ok(checklist.unanswered.includes("نوع سند"));
});

test("creates a faithful report with a human-review priority and no legal conclusion", () => {
  const message = buildIntakeMessage(valid, { trackingId: "MAV-LOCAL-123", timestamp: "زمان آزمون" });
  assert.match(message, /شناسه محلی پیش‌نویس: MAV-LOCAL-123/);
  assert.match(message, /موضوع ارجاع: چک، سفته و مطالبه وجه/);
  assert.match(message, /اولویت پیشنهادی بررسی: اولویت بالا برای بررسی انسانی/);
  assert.match(message, /شرح موضوع از زبان متقاضی/);
  assert.match(message, /گواهی عدم پرداخت/);
  assert.match(message, /رضایت پیام‌های بازاریابی: خیر/);
  assert.match(message, /تشخیص فوریت قانونی/);
  assert.match(message, /هنوز به دفتر تحویل نشده است/);
});

test("flattens control characters in one-line fields to prevent forged message sections", () => {
  const message = buildIntakeMessage({ ...valid, fullName: "نام\nشرح موضوع از زبان متقاضی\nجعل" }, { trackingId: "MAV-1", timestamp: "now" });
  assert.doesNotMatch(message, /نام\nشرح موضوع از زبان متقاضی/);
});

test("does not persist or transmit intake data from the browser script", async () => {
  const { readFile } = await import("node:fs/promises");
  const script = await readFile(new URL("../../public/mavis-offline/intake.js", import.meta.url), "utf8");
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["--check", "--input-type=module"], { input: script, encoding: "utf8" });
  assert.doesNotMatch(script, /localStorage|sessionStorage/);
  assert.match(script, /getPublicSocialChannels\(\)/);
  assert.match(script, /contact-channels\.mjs/);
  assert.doesNotMatch(script, /fetch\([^)]*method:\s*["']POST|body:/s);
  assert.match(script, /document\.execCommand\("copy"\)/);
  assert.ok(script.includes('hosts = { whatsapp: "wa.me", bale: "ble.ir", rubika: "rubika.ir" }'));
  assert.ok(script.includes('destination.searchParams.set("text", message)'));
  assert.doesNotMatch(script, /navigator\.share|AbortError/);
  assert.match(script, /کپی متن و بازکردن/);
  assert.match(script, /CHANNEL_LABELS = \{ whatsapp: "واتساپ", bale: "بله", rubika: "روبیکا" \}/);
  assert.match(script, /contactChannels/);
  assert.match(script, /document\.execCommand\("copy"\)/);
  assert.match(script, /manualCopyReady/);
  assert.match(script, /await navigator\.clipboard\.writeText\(message\)/);
  assert.match(script, /const messengerTab = window\.open\("about:blank", "_blank"\)/);
  assert.match(script, /messengerTab\.location\.replace\(destination\.toString\(\)\)/);
  assert.match(script, /messengerTab\?\.close\(\)/);
  const intakeHtml = await readFile(new URL("../../public/mavis-offline/intake.html", import.meta.url), "utf8");
  const offlineHtml = await readFile(new URL("../../public/mavis-offline/index.html", import.meta.url), "utf8");
  for (const html of [intakeHtml, offlineHtml]) {
    assert.match(html, /contact-method-panel/);
    assert.ok(html.includes(".contact-method-panel{"));
    assert.ok(html.indexOf('id="contact-channels"') < html.indexOf('id="preview"'));
  }
  assert.match(script, /window\.open\(destination\.toString\(\)/);
  assert.match(script, /data-next-step/);
  assert.match(script, /form\.reportValidity\(\)/);
  assert.match(script, /mavis:topic-detected/);
});

test("shares one in-flight public social-links request and retries after a failed offline fetch", async () => {
  const originalFetch = globalThis.fetch;
  try {
    let calls = 0;
    let requestOptions;
    globalThis.fetch = async (url, options) => {
      calls += 1;
      requestOptions = { url, ...options };
      return {
        ok: true,
        json: async () => ({ channels: [{ platform: "bale", url: "https://ble.ir/example" }] }),
      };
    };
    const shared = await import("../../public/mavis-offline/contact-channels.mjs?test=dedupe");
    const [first, second] = await Promise.all([
      shared.getPublicSocialChannels(),
      shared.getPublicSocialChannels(),
    ]);
    assert.equal(calls, 1);
    assert.equal(requestOptions.url, "/api/social-links");
    assert.equal(requestOptions.cache, "no-store");
    assert.deepEqual(first, second);
    assert.equal(first[0].platform, "bale");

    let retryCalls = 0;
    globalThis.fetch = async () => {
      retryCalls += 1;
      if (retryCalls === 1) throw new Error("offline");
      return { ok: true, json: async () => ({ channels: [] }) };
    };
    const retrying = await import("../../public/mavis-offline/contact-channels.mjs?test=retry");
    assert.deepEqual(await retrying.getPublicSocialChannels(), []);
    assert.deepEqual(await retrying.getPublicSocialChannels(), []);
    assert.equal(retryCalls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
