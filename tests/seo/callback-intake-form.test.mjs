import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  CLIENT_INTAKE_AREAS,
  CLIENT_INTAKE_CONSENT_VERSION,
  validateClientIntake,
} from "../../supabase/functions/_shared/client-intake.mjs";
import { CLIENT_INTAKE_AREA_LABELS } from "../../src/lib/client-intake-area-labels.mjs";
import {
  trackClientIntakeFormStarted,
  trackClientIntakeFormViewed,
  trackClientIntakeSubmitted,
  getRequestCtaLocation,
  trackRequestCtaClick,
} from "../../src/lib/google-analytics.mjs";

const callbackForm = readFileSync(new URL("../../src/components/CallbackIntakeForm.jsx", import.meta.url), "utf8");
const consultationPage = readFileSync(new URL("../../src/app/consultation/page.js", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
const analyticsComponent = readFileSync(new URL("../../src/components/GoogleAnalytics.jsx", import.meta.url), "utf8");
const privacyPage = readFileSync(new URL("../../src/app/privacy/page.js", import.meta.url), "utf8");

const validPayload = {
  name: "آزمایش درخواست",
  phone: "۰۹۱۶۹۱۶۵۹۰۲",
  legalArea: "property-law",
  city: "اهواز",
  consent: true,
  consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
  website: "",
};

test("callback options cover every approved private-intake area", () => {
  assert.deepEqual(Object.keys(CLIENT_INTAKE_AREA_LABELS).sort(), [...CLIENT_INTAKE_AREAS].sort());
  assert.ok(Object.values(CLIENT_INTAKE_AREA_LABELS).every((label) => typeof label === "string" && label.trim().length > 0));
});

test("callback intake reuses the strict private-intake contract", () => {
  const result = validateClientIntake(validPayload);
  assert.equal(result.ok, true);
  assert.equal(result.honeypot, false);
  assert.equal(result.data.phone, "09169165902");
  assert.equal(validateClientIntake({ ...validPayload, consent: false }).code, "CONSENT_REQUIRED");
  assert.equal(validateClientIntake({ ...validPayload, details: "private case narrative" }).code, "UNEXPECTED_FIELD");
});

test("callback form sends only minimal fields to the existing public Edge Function", () => {
  assert.match(callbackForm, /CLIENT_INTAKE_AREAS/);
  assert.match(callbackForm, /CLIENT_INTAKE_CONSENT_VERSION/);
  assert.match(callbackForm, /validateClientIntake/);
  assert.match(callbackForm, /functions\/v1\/client-intake/);
  assert.match(callbackForm, /apikey/);
  assert.match(callbackForm, /credentials:\s*"omit"/);
  assert.doesNotMatch(callbackForm, /Authorization|authorization/);
  assert.match(callbackForm, /website/);
  assert.match(callbackForm, /response\.status === 201 && result\.recorded === true\) \{\s*trackClientIntakeSubmitted/);
  assert.doesNotMatch(callbackForm, /caseDetails|caseDescription|documentUpload|type="file"|<textarea/i);
});

test("consultation page keeps the existing messenger form and exposes the callback form", () => {
  assert.match(consultationPage, /CallbackIntakeForm/);
  assert.match(consultationPage, /id="callback"/);
  assert.match(consultationPage, /DeferredRequestForm/);
  assert.match(homepage, /\/consultation#callback/);
  assert.match(analyticsComponent, /target\.hash === "#callback"/);
  assert.match(callbackForm, /trackClientIntakeFormViewed/);
  assert.match(callbackForm, /new IntersectionObserver/);
  assert.match(callbackForm, /href="\/privacy"/);
  assert.match(privacyPage, /فرم درخواست تماس تلفنی/);
});

test("callback analytics records only generic funnel metadata after successful storage", (t) => {
  const originalWindow = globalThis.window;
  const events = [];
  globalThis.window = {
    location: { hostname: "vakilahmadmousavi.ir" },
    gtag: (...args) => events.push(args),
  };
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  });

  const contactAnchor = { closest: (selector) => selector === ".contact-copy" ? {} : null };
  assert.equal(getRequestCtaLocation(contactAnchor), "contact");
  assert.equal(trackRequestCtaClick("/", "contact"), true);
  assert.equal(trackClientIntakeFormViewed("/consultation", "consultation_callback"), true);
  assert.equal(trackClientIntakeFormStarted("/consultation", "consultation_callback"), true);
  assert.equal(trackClientIntakeSubmitted("/consultation", "consultation_callback"), true);
  assert.deepEqual(events, [
    ["event", "request_cta_click", { page_path: "/", location: "contact" }],
    ["event", "client_intake_form_view", { form_id: "consultation_callback", page_path: "/consultation" }],
    ["event", "client_intake_form_start", { form_id: "consultation_callback", page_path: "/consultation" }],
    ["event", "client_intake_submitted", { form_id: "consultation_callback", page_path: "/consultation" }],
  ]);
  assert.equal(trackClientIntakeSubmitted("/consultation", "unknown_form"), false);
});
