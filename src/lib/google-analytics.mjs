import { parseCloudflareNetworkTiming } from "./performance/network-quality-analytics.mjs";

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{6,20}$/;
const WHATSAPP_HOSTS = new Set(["wa.me", "api.whatsapp.com", "web.whatsapp.com", "whatsapp.com"]);
const CONTACT_METHODS = new Set(["phone", "email", "whatsapp", "bale", "rubika"]);
const CONTACT_SOURCES = new Set(["link", "request_form", "floating_dock", "footer", "social_hub"]);

export function getGoogleAnalyticsMeasurementId(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  return MEASUREMENT_ID_PATTERN.test(candidate) ? candidate : null;
}

export function getLeadMethodFromHref(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 2048) return null;
  let url;
  try { url = new URL(value.trim(), "https://vakilahmadmousavi.ir"); } catch { return null; }
  if (url.protocol === "tel:") return "phone";
  if (url.protocol === "mailto:") return "email";
  if (url.protocol === "whatsapp:") return "whatsapp";
  if (url.protocol === "https:" && WHATSAPP_HOSTS.has(url.hostname.toLowerCase())) return "whatsapp";
  if (url.protocol === "https:" && url.hostname.toLowerCase() === "ble.ir") return "bale";
  if (url.protocol === "https:" && url.hostname.toLowerCase() === "rubika.ir") return "rubika";
  return null;
}
export const PRODUCTION_ANALYTICS_HOSTS = Object.freeze([
  "vakilahmadmousavi.ir",
  "www.vakilahmadmousavi.ir",
]);

export function getContactClickSource(anchor) {
  if (!anchor || typeof anchor.closest !== "function") return "link";
  if (anchor.closest(".site-contact-launcher")) return "floating_dock";
  if (anchor.closest(".footer-channel-groups")) return "footer";
  if (anchor.closest(".social-hub")) return "social_hub";
  return "link";
}

export function isProductionAnalyticsHost(value) {
  return typeof value === "string" && PRODUCTION_ANALYTICS_HOSTS.includes(value.trim().toLowerCase());
}

const REQUEST_CTA_LOCATIONS = new Set(["hero", "header", "connection", "service_header", "service_aside", "city", "contact", "footer", "other"]);
const CLIENT_INTAKE_FORM_IDS = new Set(["mavis_legal_navigator", "consultation_callback"]);

function getSafePagePath(pagePath) {
  return typeof pagePath === "string" && pagePath.startsWith("/")
    ? pagePath.slice(0, 2048)
    : "/";
}

function trackFunnelEvent(eventName, parameters) {
  if (typeof window === "undefined" || !isProductionAnalyticsHost(window.location?.hostname)) return false;
  if (typeof window.gtag !== "function") return false;
  window.gtag("event", eventName, parameters);
  return true;
}

export function getRequestCtaLocation(anchor) {
  if (!anchor || typeof anchor.closest !== "function") return "other";
  if (anchor.closest(".hero-actions")) return "hero";
  if (anchor.closest(".nav-cta")) return "header";
  if (anchor.closest(".connection-actions")) return "connection";
  if (anchor.closest(".article-header-cta")) return "service_header";
  if (anchor.closest(".practice-detail-aside")) return "service_aside";
  if (anchor.closest(".city-section")) return "city";
  if (anchor.closest(".contact-copy")) return "contact";
  if (anchor.closest("footer")) return "footer";
  return "other";
}

export function trackRequestCtaClick(pagePath, location = "other") {
  if (!REQUEST_CTA_LOCATIONS.has(location)) return false;
  return trackFunnelEvent("request_cta_click", {
    page_path: getSafePagePath(pagePath),
    location,
  });
}

export function trackRequestFormViewed(pagePath) {
  return trackFunnelEvent("request_form_view", {
    page_path: getSafePagePath(pagePath),
    interaction_source: "request_form",
  });
}

export function trackServiceFinderStarted(pagePath) {
  return trackFunnelEvent("service_finder_started", {
    page_path: getSafePagePath(pagePath),
    interaction_source: "service_finder",
  });
}

export function trackServiceFinderCompleted(pagePath) {
  return trackFunnelEvent("service_finder_completed", {
    page_path: getSafePagePath(pagePath),
    interaction_source: "service_finder",
  });
}

export function trackLeadContact(method, pagePath, source = "link") {
  if (!CONTACT_METHODS.has(method)) return false;
  if (typeof window === "undefined" || !isProductionAnalyticsHost(window.location?.hostname)) return false;

  if (typeof window.gtag !== "function") return false;

  const safePath = getSafePagePath(pagePath);
  const safeSource = CONTACT_SOURCES.has(source) ? source : "link";

  window.gtag("event", "contact_click", {
    method,
    page_path: safePath,
    interaction_source: safeSource,
  });
  return true;
}

export function trackRequestPrepared(pagePath, method = "whatsapp") {
  if (typeof window === "undefined" || !isProductionAnalyticsHost(window.location?.hostname)) return false;
  if (typeof window.gtag !== "function") return false;

  if (!["whatsapp", "bale", "rubika"].includes(method)) return false;

  const safePath = getSafePagePath(pagePath);

  window.gtag("event", "request_prepared", {
    method,
    page_path: safePath,
    interaction_source: "request_form",
  });
  return true;
}


export function trackClientIntakeFormViewed(pagePath = "/", formId = "consultation_callback") {
  if (!CLIENT_INTAKE_FORM_IDS.has(formId)) return false;
  return trackFunnelEvent("client_intake_form_view", {
    form_id: formId,
    page_path: getSafePagePath(pagePath),
  });
}

export function trackClientIntakeFormStarted(pagePath = "/", formId = "consultation_callback") {
  if (!CLIENT_INTAKE_FORM_IDS.has(formId)) return false;
  return trackFunnelEvent("client_intake_form_start", {
    form_id: formId,
    page_path: getSafePagePath(pagePath),
  });
}

export function trackClientIntakeSubmitted(pagePath, formId = "mavis_legal_navigator") {
  if (!CLIENT_INTAKE_FORM_IDS.has(formId)) return false;
  const parameters = { form_id: formId };
  if (typeof pagePath === "string" && pagePath.trim()) {
    parameters.page_path = getSafePagePath(pagePath);
  }
  return trackFunnelEvent("client_intake_submitted", parameters);
}

export function trackNetworkQualitySample(entries, pagePath = "/") {
  const metrics = parseCloudflareNetworkTiming(entries);
  if (!metrics) return false;

  return trackFunnelEvent("network_quality_sample", {
    page_path: getSafePagePath(pagePath),
    ...metrics,
  });
}
