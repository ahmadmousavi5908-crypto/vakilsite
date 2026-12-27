import test from "node:test";
import assert from "node:assert/strict";
import { getContactClickSource, getGoogleAnalyticsMeasurementId, getLeadMethodFromHref, getRequestCtaLocation, isProductionAnalyticsHost, trackClientIntakeSubmitted, trackLeadContact, trackNetworkQualitySample, trackRequestCtaClick, trackRequestFormViewed, trackRequestPrepared, trackServiceFinderCompleted, trackServiceFinderStarted } from "../../src/lib/google-analytics.mjs";
import { readFileSync } from "node:fs";

const analyticsComponent = readFileSync(new URL("../../src/components/GoogleAnalytics.jsx", import.meta.url), "utf8");
const requestForm = readFileSync(new URL("../../src/components/RequestForm.jsx", import.meta.url), "utf8");
const requestOriginHelper = readFileSync(new URL("../../src/lib/request-form-origin.mjs", import.meta.url), "utf8");
const serviceFinder = readFileSync(new URL("../../src/components/ServiceFinder.jsx", import.meta.url), "utf8");
const aiAssistantPage = readFileSync(new URL("../../src/app/ai-assistant/page.js", import.meta.url), "utf8");
const sharedSocialLinksClient = readFileSync(new URL("../../src/lib/public-social-links-client.mjs", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
const homepageOfficeData = readFileSync(new URL("../../src/components/HomepageOfficeData.jsx", import.meta.url), "utf8");
const homepagePhoneLinks = readFileSync(new URL("../../src/components/HomepageOfficePhoneLinks.jsx", import.meta.url), "utf8");

test("accepts a valid GA4 measurement ID and trims whitespace", () => {
  assert.equal(getGoogleAnalyticsMeasurementId(" G-4W4H01THN5 "), "G-4W4H01THN5");
});

test("rejects missing, malformed, and non-GA measurement IDs", () => {
  for (const value of [undefined, null, "", "G-", "G-INVALID!", "GTM-5LZ88DTT", "UA-123456"]) {
    assert.equal(getGoogleAnalyticsMeasurementId(value), null);
  }
});

test("recognizes phone, email, and supported WhatsApp lead links", () => {
  assert.equal(getLeadMethodFromHref("tel:+986112345678"), "phone");
  assert.equal(getLeadMethodFromHref("mailto:office@example.com"), "email");
  assert.equal(getLeadMethodFromHref("https://wa.me/989123456789"), "whatsapp");
  assert.equal(getLeadMethodFromHref("https://api.whatsapp.com/send?phone=989123456789"), "whatsapp");
  assert.equal(getLeadMethodFromHref("https://ble.ir/vakilahmadmousavi"), "bale");
  assert.equal(getLeadMethodFromHref("https://rubika.ir/vakilahmadmousavi"), "rubika");
});

test("ignores unrelated, unsafe, and oversized links", () => {
  assert.equal(getLeadMethodFromHref("https://example.com/contact"), null);
  assert.equal(getLeadMethodFromHref("javascript:alert(1)"), null);
  assert.equal(getLeadMethodFromHref("https://whatsapp.com.evil.example/send"), null);
  assert.equal(getLeadMethodFromHref("x".repeat(2049)), null);
  assert.equal(getLeadMethodFromHref(null), null);
});
test("classifies contact click sources without inspecting link destinations", () => {
  const cases = [
    [".site-contact-launcher", "floating_dock"],
    [".footer-channel-groups", "footer"],
    [".social-hub", "social_hub"],
  ];

  for (const [selector, expected] of cases) {
    const anchor = { closest: (candidate) => candidate === selector ? {} : null };
    assert.equal(getContactClickSource(anchor), expected);
  }

  assert.equal(getContactClickSource({ closest: () => null }), "link");
  assert.equal(getContactClickSource(null), "link");
});

test("allows analytics only on the canonical production host", () => {
  assert.equal(isProductionAnalyticsHost("vakilahmadmousavi.ir"), true);
  assert.equal(isProductionAnalyticsHost("WWW.VAKILAHMADMousavi.IR"), true);
  assert.equal(isProductionAnalyticsHost("localhost"), false);
  assert.equal(isProductionAnalyticsHost("127.0.0.1"), false);
  assert.equal(isProductionAnalyticsHost("vakilsite-staging.workers.dev"), false);
  assert.equal(isProductionAnalyticsHost("preview.vakilahmadmousavi.ir"), false);
  assert.equal(isProductionAnalyticsHost(null), false);
});

test("tracks direct contact and request-form WhatsApp intent with a clear source", () => {
  const originalWindow = globalThis.window;
  const calls = [];
  globalThis.window = {
    location: { hostname: "vakilahmadmousavi.ir" },
    gtag: (...args) => calls.push(args),
  };

  try {
    assert.equal(trackLeadContact("whatsapp", "/", "request_form"), true);
    assert.equal(trackLeadContact("phone", "/services/property-law", "link"), true);
    assert.equal(trackLeadContact("bale", "/contact", "request_form"), true);
    assert.equal(trackLeadContact("rubika", "/contact", "request_form"), true);
    assert.equal(trackLeadContact("phone", "/contact", "footer"), true);
    assert.equal(trackLeadContact("whatsapp", "/contact", "social_hub"), true);
    assert.equal(trackLeadContact("bale", "/contact", "floating_dock"), true);
    assert.equal(trackRequestPrepared("/contact", "bale"), true);
    assert.ok(calls.every(([, , parameters]) => !Object.hasOwn(parameters, "source")));
    assert.deepEqual(calls, [
      ["event", "contact_click", { method: "whatsapp", page_path: "/", interaction_source: "request_form" }],
      ["event", "contact_click", { method: "phone", page_path: "/services/property-law", interaction_source: "link" }],
      ["event", "contact_click", { method: "bale", page_path: "/contact", interaction_source: "request_form" }],
      ["event", "contact_click", { method: "rubika", page_path: "/contact", interaction_source: "request_form" }],
      ["event", "contact_click", { method: "phone", page_path: "/contact", interaction_source: "footer" }],
      ["event", "contact_click", { method: "whatsapp", page_path: "/contact", interaction_source: "social_hub" }],
      ["event", "contact_click", { method: "bale", page_path: "/contact", interaction_source: "floating_dock" }],
      ["event", "request_prepared", { method: "bale", page_path: "/contact", interaction_source: "request_form" }],
    ]);
    assert.equal(trackLeadContact("unknown", "/", "link"), false);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("tracks request funnel milestones without sending selected topics or personal details", () => {
  const originalWindow = globalThis.window;
  const calls = [];
  globalThis.window = {
    location: { hostname: "vakilahmadmousavi.ir" },
    gtag: (...args) => calls.push(args),
  };

  try {
    assert.equal(trackRequestCtaClick("/", "hero"), true);
    assert.equal(trackRequestFormViewed("/"), true);
    assert.equal(trackServiceFinderStarted("/"), true);
    assert.equal(trackServiceFinderCompleted("/services/family-law"), true);
    assert.equal(trackClientIntakeSubmitted(), true);
    assert.equal(trackRequestCtaClick("/", "unapproved-location"), false);
    assert.deepEqual(calls, [
      ["event", "request_cta_click", { page_path: "/", location: "hero" }],
      ["event", "request_form_view", { page_path: "/", interaction_source: "request_form" }],
      ["event", "service_finder_started", { page_path: "/", interaction_source: "service_finder" }],
      ["event", "service_finder_completed", { page_path: "/services/family-law", interaction_source: "service_finder" }],
      ["event", "client_intake_submitted", { form_id: "mavis_legal_navigator" }],
    ]);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("classifies request CTA placement using a fixed allowlist", () => {
  const cases = [
    [".hero-actions", "hero"],
    [".nav-cta", "header"],
    [".connection-actions", "connection"],
    [".article-header-cta", "service_header"],
    [".practice-detail-aside", "service_aside"],
    [".article-sidebar-card", "article"],
    [".city-section", "city"],
    ["footer", "footer"],
  ];

  for (const [selector, expected] of cases) {
    const anchor = { closest: (candidate) => candidate === selector ? {} : null };
    assert.equal(getRequestCtaLocation(anchor), expected);
  }

  assert.equal(getRequestCtaLocation({ closest: () => null }), "other");
  assert.equal(getRequestCtaLocation(null), "other");
});

test("does not track when the GA4 runtime is unavailable", () => {
  const originalWindow = globalThis.window;
  try {
    delete globalThis.window;
    assert.equal(trackLeadContact("whatsapp", "/", "request_form"), false);
  } finally {
    if (originalWindow !== undefined) globalThis.window = originalWindow;
  }
});

test("tracks phone, email, and WhatsApp actions from the global contact dock", () => {
  const contactDock = readFileSync(new URL("../../src/components/SocialContactDock.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(contactDock, /getLeadMethodFromHref, trackLeadContact/);
  assert.doesNotMatch(contactDock, /trackLeadContact|getLeadMethodFromHref/);
  assert.match(analyticsComponent, /trackLeadContact\(method, window\.location\.pathname, getContactClickSource\(anchor\)\)/);
  assert.match(analyticsComponent, /trackRequestCtaClick\(window\.location\.pathname, getRequestCtaLocation\(anchor\)\)/);
  assert.match(analyticsComponent, /target\.hash === "#contact"/);
  assert.match(analyticsComponent, /target\.pathname === "\/legal-navigator"/);
  assert.match(analyticsComponent, /target\.hash === "#request-follow-up"/);
});

test("gates the GA4 component to production and instruments the request form", () => {
  assert.match(analyticsComponent, /isProductionAnalyticsHost\(window\.location\.hostname\)/);
  assert.match(analyticsComponent, /__vakilsiteGaScriptLoaded/);
  assert.match(analyticsComponent, /window\.setTimeout\(loadGoogleAnalytics,\s*8000\)/);
  for (const eventName of ["pointerdown", "keydown", "touchstart"]) {
    assert.match(analyticsComponent, new RegExp(eventName));
  }
  assert.doesNotMatch(analyticsComponent, /["']scroll["']/);
  assert.doesNotMatch(analyticsComponent, /from "next\/script"/);
  assert.doesNotMatch(analyticsComponent, /useState/);
  assert.match(requestForm, /params\.get\("service"\)/);
  assert.match(requestForm, /getRequestOriginPage\(window\.location\.search, window\.location\.pathname\)/);
  assert.match(requestForm, /function trackRequestHandoff\(method, pagePath\)/);
  assert.match(requestForm, /trackLeadContact\(method, pagePath, "request_form"\)/);
  assert.match(requestForm, /trackRequestPrepared\(pagePath, method\)/);
  assert.doesNotMatch(analyticsComponent, /new window\.IntersectionObserver/);
  assert.match(requestForm, /new IntersectionObserver/);
  assert.match(requestForm, /trackRequestFormViewed\(getRequestOriginPage\(window\.location\.search, window\.location\.pathname\)\)/);
  assert.match(serviceFinder, /trackServiceFinderStarted\(window\.location\.pathname\)/);
  assert.match(serviceFinder, /trackServiceFinderCompleted\(window\.location\.pathname\)/);
  assert.match(serviceFinder, /finderStartedRef/);
  const whatsappOpen = requestForm.indexOf("window.open(destination.toString()");
  const whatsappTrack = requestForm.indexOf("trackRequestHandoff(channel.platform, originPage)", whatsappOpen);
  const messengerTab = requestForm.indexOf("const messengerTab = window.open");
  const clipboardSuccess = requestForm.indexOf("if (copied) {", messengerTab);
  const socialTrack = requestForm.indexOf("trackRequestHandoff(channel.platform, originPage)", clipboardSuccess);
  const manualOpen = requestForm.indexOf("window.open(manualCopyChannel.url");
  const manualTrack = requestForm.indexOf("trackRequestHandoff(manualCopyChannel.platform, manualCopyOriginPage)", manualOpen);
  assert.ok(whatsappOpen >= 0 && whatsappTrack > whatsappOpen);
  assert.ok(clipboardSuccess > messengerTab && socialTrack > clipboardSuccess);
  assert.ok(manualTrack > manualOpen);
  assert.match(requestForm, /loadPublicSocialLinks/);
  assert.match(sharedSocialLinksClient, /fetcher\(["\']\/api\/social-links/);
  assert.match(requestForm, /request-channel-picker/);
  assert.doesNotMatch(requestForm, /navigator\.share|AbortError/);
  assert.match(requestForm, /document\.execCommand\("copy"\)/);
  assert.match(requestForm, /await navigator\.clipboard\.writeText\(message\)/);
  assert.match(requestForm, /const messengerTab = window\.open\("about:blank", "_blank"\)/);
  assert.match(requestForm, /messengerTab\.location\.replace\(channel\.url\)/);
  assert.match(requestForm, /messengerTab\?\.close\(\)/);
  assert.match(requestForm, /متن را کپی کردم؛ بازکردن/);
  assert.match(requestForm, /request-channel-feedback/);
  assert.doesNotMatch(requestForm, /window\.alert/);
  assert.ok(requestOriginHelper.includes('/^\\/services\\/[a-z0-9-]{1,100}$/'));
});

test("does not track a lead event until the production GA4 runtime is initialized", () => {
  const originalWindow = globalThis.window;
  globalThis.window = {
    location: { hostname: "vakilahmadmousavi.ir" },
    dataLayer: [],
  };

  try {
    assert.equal(trackLeadContact("whatsapp", "/services", "request_form"), false);
    assert.equal(globalThis.window.dataLayer.length, 0);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("never queues contact events on localhost or staging hosts", () => {
  const originalWindow = globalThis.window;
  globalThis.window = {
    location: { hostname: "localhost" },
    dataLayer: [],
  };

  try {
    assert.equal(trackLeadContact("whatsapp", "/", "request_form"), false);
    assert.equal(globalThis.window.dataLayer.length, 0);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});


test("AI assistant request handoff uses admin-managed messengers and tracks prepared requests", () => {
  assert.match(aiAssistantPage, /loadPublicSocialLinks\(\)/);
  assert.match(aiAssistantPage, /const channel = channels\[0\]/);
  assert.match(aiAssistantPage, /const hosts = \{ whatsapp: "wa\.me", bale: "ble\.ir", rubika: "rubika\.ir" \}/);
  assert.match(aiAssistantPage, /trackLeadContact\(channel\.platform, window\.location\.pathname, "request_form"\)/);
  assert.match(aiAssistantPage, /trackRequestPrepared\(window\.location\.pathname, channel\.platform\)/);
  assert.match(aiAssistantPage, /await navigator\.clipboard\.writeText\(message\)/);
  assert.match(aiAssistantPage, /copyTextSynchronously\(message\)/);
  assert.match(aiAssistantPage, /messengerTab\.location\.replace\(destination\.toString\(\)\)/);
  assert.match(aiAssistantPage, /role="status" aria-live="polite"/);
  assert.doesNotMatch(aiAssistantPage, /NEXT_PUBLIC_WHATSAPP_NUMBER|989169165902|window\.alert/);
});


test("offers a one-tap office call from the hero using the centrally managed phone setting", () => {
  assert.doesNotMatch(homepage, /officePhoneLinks\[0\]/u);
  assert.match(homepage, /<HomepageOfficePhoneLinks variant="hero" \/>/u);
  assert.match(homepagePhoneLinks, /تماس مستقیم با دفتر/u);
  assert.match(homepagePhoneLinks, /href=\{firstPhone\?\.url \|\| "tel:\+989169165902"\}/u);
  assert.match(homepagePhoneLinks, /loadPublicSocialLinks\(\)/u);
  assert.match(homepagePhoneLinks, /getFallbackPhoneChannels\(\)/u);
  assert.match(homepageOfficeData, /cache\(getOfficeLocationForStructuredData\)/u);
  assert.equal((homepageOfficeData.match(/await getCachedOfficeLocation\(\)/gu) || []).length, 1);
});

test("keeps the homepage lightweight while linking visitors to the full legal article library", () => {
  assert.match(homepage, /articles\.slice\(0, 4\)\.map/u);
  assert.match(homepage, /Link href="\/articles">ورود به کتابخانه راهنماهای حقوقی/u);
});

test("tracks privacy-safe real visitor network quality samples", () => {
  const originalWindow = globalThis.window;
  const calls = [];
  globalThis.window = {
    location: { hostname: "vakilahmadmousavi.ir" },
    gtag: (...args) => calls.push(args),
  };

  try {
    assert.equal(trackNetworkQualitySample([
      { name: "cfnet", description: "asn=197207|proto=HTTP/3|colo=FRA|quic=84|rate=245760" },
    ], "/"), true);
    assert.deepEqual(calls, [[
      "event",
      "network_quality_sample",
      {
        page_path: "/",
        carrier_asn: 197207,
        edge_colo: "FRA",
        transport_protocol: "HTTP/3",
        client_rtt_ms: 84,
        delivery_rate_bytes_per_second: 245760,
      },
    ]]);
    assert.equal(trackNetworkQualitySample([], "/"), false);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("keeps full browser performance diagnostics out of the shared analytics module", () => {
  const analyticsLibrary = readFileSync(new URL("../../src/lib/google-analytics.mjs", import.meta.url), "utf8");
  const lightweightParser = readFileSync(new URL("../../src/lib/performance/client-network-timing.mjs", import.meta.url), "utf8");
  const diagnostics = readFileSync(new URL("../../src/lib/performance/network-quality-analytics.mjs", import.meta.url), "utf8");

  assert.match(analyticsLibrary, /from "\.\/performance\/client-network-timing\.mjs"/);
  assert.doesNotMatch(analyticsLibrary, /network-quality-analytics\.mjs/);
  assert.match(diagnostics, /from "\.\/client-network-timing\.mjs"/);
  assert.match(analyticsComponent, /import\("\.\.\/lib\/performance\/network-quality-analytics\.mjs"\)/);
  assert.match(lightweightParser, /export function parseCloudflareNetworkTiming/);
});
