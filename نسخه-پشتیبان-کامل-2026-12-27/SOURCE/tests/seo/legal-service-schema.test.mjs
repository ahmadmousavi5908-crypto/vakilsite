import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { KHUZESTAN_SERVICE_AREAS } from "../../src/data/khuzestan-service-areas.js";
import { practiceAreas } from "../../src/data/practice-areas.js";
import { getStaticPageSearchSignals } from "../../src/lib/seo/static-page-search-signals.mjs";
import { buildLegalServiceSchema, buildPracticeAreaServiceSchema, buildKhuzestanRegionalServiceSchema, normalizePublicOfficeName } from "../../src/lib/seo/structured-content-schema.mjs";

const siteUrl = "https://vakilahmadmousavi.ir";

test("normalizes the owner-configured compact office name without changing unrelated names", () => {
  assert.equal(normalizePublicOfficeName("وکیل سیداحمدموسوی"), "وکیل سید احمد موسوی");
  assert.equal(normalizePublicOfficeName("  دفتر خدمات حقوقی سید احمد موسوی  "), "دفتر خدمات حقوقی سید احمد موسوی");
});

test("does not publish legal service location when the office is not explicitly public", () => {
  assert.equal(buildLegalServiceSchema(siteUrl, null), null);
  assert.equal(buildLegalServiceSchema(siteUrl, {
    is_location_public: false,
    address: "نشانی خصوصی",
    city: "اهواز",
    province: "خوزستان",
  }), null);
});

test("builds LegalService schema from complete public office details", () => {
  const schema = buildLegalServiceSchema(siteUrl, {
    is_location_public: true,
    office_name: "دفتر خدمات حقوقی سید احمد موسوی",
    address: "کیانپارس، خیابان نمونه",
    city: "اهواز",
    province: "خوزستان",
    latitude: 31.3184,
    longitude: 48.6706,
    map_url: "https://maps.google.com/?q=31.3184,48.6706",
    phone: "09169165902",
  });

  assert.deepEqual(schema["@type"], ["LegalService", "LocalBusiness"]);
  assert.deepEqual(schema.sameAs, ["https://www.instagram.com/vakilahmadmousavi/", "https://ble.ir/vakilahmadmousavi"]);
  assert.equal(schema["@id"], siteUrl + "/#legal-service-office");
  assert.equal(schema.name, "دفتر خدمات حقوقی سید احمد موسوی");
  assert.deepEqual(schema.address, {
    "@type": "PostalAddress",
    addressLocality: "اهواز",
    addressRegion: "خوزستان",
    addressCountry: "IR",
  });
  assert.equal("streetAddress" in schema.address, false);
  assert.equal("geo" in schema, false);
  assert.equal("hasMap" in schema, false);
  assert.equal(schema.telephone, "+98 916 916 5902");
  assert.deepEqual(
    schema.areaServed.filter((area) => area["@type"] === "Place").map((area) => area.name),
    KHUZESTAN_SERVICE_AREAS,
  );
  assert.equal(KHUZESTAN_SERVICE_AREAS.length, 30);
  assert.equal(new Set(KHUZESTAN_SERVICE_AREAS).size, 30);
  assert.equal(schema.areaServed.length, 31);
  assert.deepEqual(schema.areaServed.at(-1), {
    "@type": "AdministrativeArea",
    name: "استان خوزستان",
  });
  assert.equal(schema.areaServed.some((area) => area["@type"] === "Country"), false);
});

test("describes the Khuzestan hub as a regional service without claiming branches", () => {
  const schema = buildKhuzestanRegionalServiceSchema(siteUrl);
  assert.equal(schema["@type"], "Service");
  assert.equal(schema["@id"], siteUrl + "/locations/khuzestan#regional-legal-services");
  assert.equal(schema.url, siteUrl + "/locations/khuzestan");
  assert.equal(schema.provider["@id"], siteUrl + "/#attorney");
  assert.deepEqual(
    schema.areaServed.filter((area) => area["@type"] === "Place").map((area) => area.name),
    KHUZESTAN_SERVICE_AREAS,
  );
  assert.deepEqual(schema.areaServed.at(-1), {
    "@type": "AdministrativeArea",
    name: "استان خوزستان",
  });
  assert.match(schema.description, /دفتر فعالیت در اهواز مستقر است/u);
  assert.match(schema.description, /پس از بررسی موضوع و مرجع رسیدگی/u);
});

test("formats already-international Iranian office phones exactly like the visible contact label", () => {
  const schema = buildLegalServiceSchema(siteUrl, {
    is_location_public: true,
    office_name: "وکیل سید احمد موسوی",
    address: "خوزستان اهواز",
    city: "اهواز",
    province: "خوزستان",
    phone: "+989169165902",
  });

  assert.equal(schema.telephone, "+98 916 916 5902");
});

test("publishes city and region without mislabeling them as a street address", () => {
  const schema = buildLegalServiceSchema(siteUrl, {
    is_location_public: true,
    office_name: "وکیل سیداحمدموسوی",
    address: "خوزستان اهواز",
    city: "اهواز",
    province: "خوزستان",
  });

  assert.deepEqual(schema.address, {
    "@type": "PostalAddress",
    addressLocality: "اهواز",
    addressRegion: "خوزستان",
    addressCountry: "IR",
  });
  assert.equal("streetAddress" in schema.address, false);
  assert.equal("telephone" in schema, false);
  assert.equal(schema.name, "وکیل سید احمد موسوی");
});

test("omits incomplete or invalid optional office fields", () => {
  const schema = buildLegalServiceSchema(siteUrl, {
    is_location_public: true,
    address: "اهواز",
    city: "اهواز",
    province: "خوزستان",
    latitude: "",
    longitude: "",
    map_url: "javascript:alert(1)",
    phone: "not-a-phone",
  });

  assert.deepEqual(schema["@type"], ["LegalService", "LocalBusiness"]);
  assert.deepEqual(schema.sameAs, ["https://www.instagram.com/vakilahmadmousavi/", "https://ble.ir/vakilahmadmousavi"]);
  assert.equal("streetAddress" in schema.address, false);
  assert.equal("geo" in schema, false);
  assert.equal("hasMap" in schema, false);
  assert.equal("telephone" in schema, false);
});


test("keeps the homepage visible brand, WebSite, Service and root metadata on the canonical attorney name", () => {
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const homepageOfficeData = readFileSync(new URL("../../src/components/HomepageOfficeData.jsx", import.meta.url), "utf8");
  const homepagePhoneLinks = readFileSync(new URL("../../src/components/HomepageOfficePhoneLinks.jsx", import.meta.url), "utf8");
  const layout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");

  assert.equal(homepage.split('<strong>وکیل سید احمد موسوی</strong>').length - 1, 2);
  assert.equal(homepage.split('name: "وکیل سید احمد موسوی"').length - 1, 2);
  assert.ok(homepage.includes("sameAs: ATTORNEY_OFFICIAL_SOCIAL_PROFILE_URLS"));
  assert.ok(homepage.includes('disambiguatingDescription: "وکیل پایه یک دادگستری در اهواز با شماره پروانه ۷۴۵۱۶، عضو مرکز وکلای قوه قضائیه و دارای کارشناسی ارشد حقوق جزا."'));
  assert.ok(homepage.includes('propertyID: "شماره پروانه وکالت صادره از مرکز وکلای قوه قضائیه"'));
  assert.ok(homepage.includes('<HomepageOfficePhoneLinks variant="hero" />'));
  assert.ok(homepagePhoneLinks.includes("buildFallbackPublicContactChannels"));
  assert.ok(homepagePhoneLinks.includes("loadPublicSocialLinks()"));
  assert.ok(homepageOfficeData.includes("[location?.phone, ...PUBLIC_OFFICE_PHONE_FALLBACKS]"));
  assert.ok(homepageOfficeData.includes("buildLegalServiceSchema("));
  assert.ok(homepageOfficeData.includes("phone: getOfficePhoneLabels(normalizedLocation)[0] || null"));
  assert.ok(homepageOfficeData.includes("cache(getOfficeLocationForStructuredData)"));
  assert.equal(homepageOfficeData.match(/await getCachedOfficeLocation\(\)/gu)?.length, 1);
  const deploymentWorkflow = readFileSync(
    new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url),
    "utf8",
  );
  assert.ok(deploymentWorkflow.includes('Array.isArray(legalService["@type"])'));
  assert.ok(deploymentWorkflow.includes('legalServiceTypes.includes("LegalService")'));
  assert.ok(deploymentWorkflow.includes('legalServiceTypes.includes("LocalBusiness")'));
  assert.ok(deploymentWorkflow.includes("Public office-location API must not expose private location fields: "));
  assert.ok(deploymentWorkflow.includes("LegalService JSON-LD must not expose streetAddress, geo or hasMap."));
  assert.ok(deploymentWorkflow.includes("Visible public phone numbers:"));
  assert.ok(layout.includes('default: "وکیل سید احمد موسوی | وکیل پایه یک در اهواز و خوزستان"'));
  assert.ok(layout.includes('applicationName: "وکیل سید احمد موسوی"'));
  assert.ok(layout.includes('title: "وکیل سید احمد موسوی | اهواز و خوزستان"'));
  assert.ok(layout.includes('siteName: "وکیل سید احمد موسوی"'));
});

test("never exposes exact office coordinates or map URLs in public structured data", () => {
  const schema = buildLegalServiceSchema(siteUrl, {
    is_location_public: true,
    office_name: "وکیل سید احمد موسوی",
    address: "نشانی دقیق خصوصی",
    city: "اهواز",
    province: "خوزستان",
    latitude: 31.3193376,
    longitude: 48.6832329,
    map_url: "https://maps.google.com/?q=31.3193376,48.6832329",
    phone: "09169165902",
  });

  assert.deepEqual(schema.address, {
    "@type": "PostalAddress",
    addressLocality: "اهواز",
    addressRegion: "خوزستان",
    addressCountry: "IR",
  });
  assert.equal("streetAddress" in schema.address, false);
  assert.equal("geo" in schema, false);
  assert.equal("hasMap" in schema, false);
});

test("uses the same verified Khuzestan service area for practice-area pages", () => {
  const schema = buildPracticeAreaServiceSchema(siteUrl, {
    slug: "property-law",
    title: "دعاوی ملکی",
    description: "بررسی حقوقی اختلافات ملکی در اهواز و خوزستان",
  });

  assert.deepEqual(
    schema.areaServed.filter((area) => area["@type"] === "Place").map((area) => area.name),
    KHUZESTAN_SERVICE_AREAS,
  );
  assert.deepEqual(schema.areaServed.at(-1), {
    "@type": "AdministrativeArea",
    name: "استان خوزستان",
  });
});


test("publishes an honest last-modified date for all practice-area pages", () => {
  const page = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(page.includes('import { getStaticPageSearchSignals }'));
  assert.ok(page.includes('const pageLastModified = area.lastReviewed || (siteUrl ? getStaticPageSearchSignals("/services/" + area.slug, siteUrl).lastModified : null);'));
  assert.ok(page.includes("dateModified: pageLastModified"));
  assert.equal(practiceAreas.length, 13);
  for (const area of practiceAreas) {
    const signals = getStaticPageSearchSignals("/services/" + area.slug, siteUrl);
    assert.ok(area.lastReviewed || signals.lastModified, "Missing verified modification date for " + area.slug);
  }
});

test("keeps the route loading fallback as a status region, not a second main landmark", () => {
  const loading = readFileSync(new URL("../../src/app/loading.js", import.meta.url), "utf8");
  assert.match(loading, /role="status"/u);
  assert.match(loading, /aria-live="polite"/u);
  assert.doesNotMatch(loading, /<main\b/u);
  assert.doesNotMatch(loading, /<p>/u);
});

test("highlights criminal-law education without narrowing the firm's other legal services", () => {
  const page = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(page.includes('slug === "criminal-law"'));
  assert.ok(page.includes("کارشناسی ارشد حقوق جزا و جرم‌شناسی"));
  assert.ok(page.includes("خدمات و بررسی پرونده‌ها به حوزه کیفری محدود نیست"));
});
