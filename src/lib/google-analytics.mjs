const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{6,20}$/;
const WHATSAPP_HOSTS = new Set(["wa.me", "api.whatsapp.com", "web.whatsapp.com", "whatsapp.com"]);
const CONTACT_METHODS = new Set(["phone", "email", "whatsapp", "bale", "rubika"]);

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

export function isProductionAnalyticsHost(value) {
  return typeof value === "string" && PRODUCTION_ANALYTICS_HOSTS.includes(value.trim().toLowerCase());
}

export function trackLeadContact(method, pagePath, source = "link") {
  if (!CONTACT_METHODS.has(method)) return false;
  if (typeof window === "undefined" || !isProductionAnalyticsHost(window.location?.hostname)) return false;

  if (typeof window.gtag !== "function") return false;

  const safePath = typeof pagePath === "string" && pagePath.startsWith("/")
    ? pagePath.slice(0, 2048)
    : "/";
  const safeSource = source === "request_form" ? "request_form" : "link";

  window.gtag("event", "contact_click", {
    method,
    page_path: safePath,
    source: safeSource,
  });
  return true;
}

export function trackRequestPrepared(pagePath, method = "whatsapp") {
  if (typeof window === "undefined" || !isProductionAnalyticsHost(window.location?.hostname)) return false;
  if (typeof window.gtag !== "function") return false;

  if (!["whatsapp", "bale", "rubika"].includes(method)) return false;

  const safePath = typeof pagePath === "string" && pagePath.startsWith("/")
    ? pagePath.slice(0, 2048)
    : "/";

  window.gtag("event", "request_prepared", {
    method,
    page_path: safePath,
    source: "request_form",
  });
  return true;
}


const LEAD_SOURCES = new Set(["callback_form", "mavis_intake"]);

export function trackGenerateLead(pagePath, source = "callback_form") {
  if (typeof window === "undefined" || typeof window.gtag !== "function" || !LEAD_SOURCES.has(source)) {
    return false;
  }

  const safePath = typeof pagePath === "string" && pagePath.startsWith("/")
    ? pagePath.slice(0, 2048)
    : "/";

  window.gtag("event", "generate_lead", {
    method: source,
    page_path: safePath,
  });
  return true;
}
