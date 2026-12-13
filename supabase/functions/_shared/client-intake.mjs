export const CLIENT_INTAKE_CONSENT_VERSION = "2026-12-06";

export const CLIENT_INTAKE_AREAS = Object.freeze([
  "criminal-law",
  "family-law",
  "property-law",
  "contracts-and-obligations",
  "claims-and-enforcement",
  "registration-law",
  "labor-social-security",
  "administrative-law",
  "tax-law",
  "insurance-liability",
  "commercial-law",
  "inheritance-estate",
  "legal-consultation",
 ]);

export const CLIENT_INTAKE_AREA_LABELS = Object.freeze({
  "criminal-law": "دعاوی کیفری",
  "family-law": "حقوق خانواده",
  "property-law": "حقوق ملکی",
  "contracts-and-obligations": "قراردادها و تعهدات",
  "claims-and-enforcement": "مطالبات و اجرای احکام",
  "registration-law": "امور ثبتی",
  "labor-social-security": "کار و تأمین اجتماعی",
  "administrative-law": "حقوق اداری",
  "tax-law": "حقوق مالیاتی",
  "insurance-liability": "بیمه و مسئولیت",
  "commercial-law": "تجارت و امور شرکت‌ها",
  "inheritance-estate": "ارث و انحصار وراثت",
  "legal-consultation": "مشاوره حقوقی",
});

const ALLOWED_FIELDS = new Set([
  "name",
  "phone",
  "legalArea",
  "city",
  "consent",
  "consentVersion",
  "website",
]);

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeDigits(value) {
  return String(value).replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(digit);
    if (persianIndex >= 0) return String(persianIndex);
    return String(ARABIC_DIGITS.indexOf(digit));
  });
}

function cleanText(value) {
  return typeof value === "string"
    ? value.normalize("NFC").replace(/\p{Cc}/gu, "").trim()
    : "";
}

export function validateClientIntake(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, code: "INVALID_BODY" };
  }

  if (Object.keys(payload).some((key) => !ALLOWED_FIELDS.has(key))) {
    return { ok: false, code: "UNEXPECTED_FIELD" };
  }

  const website = cleanText(payload.website);
  if (website) return { ok: true, honeypot: true };

  const name = cleanText(payload.name);
  const city = cleanText(payload.city);
  const phone = normalizeDigits(payload.phone ?? "").replace(/[\s()-]/g, "");
  const legalArea = cleanText(payload.legalArea);

  if (name.length < 2 || name.length > 80) {
    return { ok: false, code: "INVALID_NAME" };
  }
  if (!/^\+?[0-9]{8,15}$/.test(phone)) {
    return { ok: false, code: "INVALID_PHONE" };
  }
  if (!CLIENT_INTAKE_AREAS.includes(legalArea)) {
    return { ok: false, code: "INVALID_LEGAL_AREA" };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, code: "INVALID_CITY" };
  }
  if (payload.consent !== true) {
    return { ok: false, code: "CONSENT_REQUIRED" };
  }
  if (payload.consentVersion !== CLIENT_INTAKE_CONSENT_VERSION) {
    return { ok: false, code: "CONSENT_VERSION_REQUIRED" };
  }

  return {
    ok: true,
    honeypot: false,
    data: {
      name,
      phone,
      legalArea,
      city,
      consent: true,
      consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
    },
  };
}
