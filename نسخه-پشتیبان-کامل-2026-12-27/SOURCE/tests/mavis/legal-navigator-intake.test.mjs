import assert from "node:assert/strict";
import test from "node:test";

import {
  CLIENT_INTAKE_AREAS,
  CLIENT_INTAKE_CONSENT_VERSION,
  validateClientIntake,
} from "../../supabase/functions/_shared/client-intake.mjs";

import { legalNavigatorAreas } from "../../src/data/legal-navigator.mjs";
import { practiceAreas } from "../../src/data/practice-areas.js";

test("navigator covers all 13 current service routes", () => {
  assert.equal(legalNavigatorAreas.length, 13);
  assert.equal(practiceAreas.length, 13);
  assert.equal(new Set(legalNavigatorAreas.map((area) => area.slug)).size, 13);
  assert.deepEqual(
    legalNavigatorAreas.map((area) => area.slug).sort(),
    practiceAreas.map((area) => area.slug).sort(),
  );
  assert.deepEqual(
    legalNavigatorAreas.map((area) => area.slug).sort(),
    [...CLIENT_INTAKE_AREAS].sort(),
  );
});

test("every navigator area has a service route and actionable checklist", () => {
  for (const area of legalNavigatorAreas) {
    assert.match(area.servicePath, /^\/services\/[a-z0-9-]+$/);
    assert.ok(area.roles.length >= 2);
    assert.ok(area.stages.length >= 3);
    assert.ok(area.checklist.length >= 4);
    assert.ok(area.nextSteps.length >= 2);
  }
});

test("intake accepts Persian digits and normalizes phone safely", () => {
  const result = validateClientIntake({
    name: "آزمایش کاربر",
    phone: "۰۹۱۲-۳۴۵-۶۷۸۹",
    legalArea: "family-law",
    city: "اهواز",
    consent: true,
    consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
    website: "",
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.phone, "09123456789");
  assert.equal(result.data.city, "اهواز");
});

test("intake rejects case narratives, documents and unknown fields", () => {
  const result = validateClientIntake({
    name: "آزمایش کاربر",
    phone: "09123456789",
    legalArea: "family-law",
    city: "اهواز",
    consent: true,
    consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
    caseDetails: "private details",
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "UNEXPECTED_FIELD");
});

test("intake requires explicit current consent", () => {
  const base = {
    name: "آزمایش کاربر",
    phone: "09123456789",
    legalArea: "family-law",
    city: "اهواز",
    consent: false,
    consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
  };
  assert.equal(validateClientIntake(base).code, "CONSENT_REQUIRED");
  assert.equal(validateClientIntake({ ...base, consent: true, consentVersion: "old" }).code, "CONSENT_VERSION_REQUIRED");
});

test("honeypot submissions are silently accepted without producing data", () => {
  const result = validateClientIntake({
    name: "Bot",
    phone: "09123456789",
    legalArea: "family-law",
    city: "Tehran",
    consent: true,
    consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
    website: "https://spam.example",
  });
  assert.equal(result.ok, true);
  assert.equal(result.honeypot, true);
  assert.equal(result.data, undefined);
});
