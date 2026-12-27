export const CACHEABLE_PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/lawyer-cooperation",
  "/articles",
  "/legal-glossary",
  "/legal-library",
  "/legal-library/catalog",
  "/locations/khuzestan",
  "/legal-navigator",
  "/consultation",
  "/services",
  "/services/administrative-law",
  "/services/claims-and-enforcement",
  "/services/commercial-law",
  "/services/contracts-and-obligations",
  "/services/criminal-law",
  "/services/family-law",
  "/services/inheritance-estate",
  "/services/insurance-liability",
  "/services/labor-social-security",
  "/services/legal-consultation",
  "/services/property-law",
  "/services/registration-law",
  "/services/tax-law",
]);

const EMPTY_COOKIE_CACHE_DIAGNOSTICS = {
  cookieCount: 0,
  unknownCookieCount: 0,
  hasCloudflareBotCookie: false,
  hasCloudflareChallengeCookie: false,
  hasCloudflareClearanceCookie: false,
  hasSupabaseSessionCookie: false,
};

// Cloudflare clearance proves challenge completion; it does not personalize public HTML.
const NON_PERSONAL_PUBLIC_COOKIE_NAME = /^(?:_ga(?:_[a-z0-9]+)?|_gid|_gat(?:_[a-z0-9]+)?|_gcl_(?:au|aw|dc|gb|gs)|__utm[a-z]+|cf_clearance)$/i;
const PUBLIC_SUPABASE_SESSION_COOKIE_NAME = /^sb-jroflcmiczfwtmiaxmpd-auth-token(?:\.\d+)?$/i;

function hasUnknownOrPrivateCookies(request, { allowPublicSupabaseSession = false } = {}) {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader?.trim()) return false;

  return cookieHeader.split(";").some((part) => {
    const separator = part.indexOf("=");
    const name = (separator < 0 ? part : part.slice(0, separator)).trim();
    if (!name || NON_PERSONAL_PUBLIC_COOKIE_NAME.test(name)) return false;
    if (allowPublicSupabaseSession && PUBLIC_SUPABASE_SESSION_COOKIE_NAME.test(name)) return false;
    return true;
  });
}

export function getPublicApiCacheDecision(request) {
  if (!request || request.method !== "GET" || !request.headers) {
    return { cacheable: false, reason: "invalid_request", ...EMPTY_COOKIE_CACHE_DIAGNOSTICS };
  }

  const url = new URL(request.url);
  if (url.pathname !== "/api/social-links" || url.search !== "") {
    return { cacheable: false, reason: "not_allowlisted", ...EMPTY_COOKIE_CACHE_DIAGNOSTICS };
  }

  const cookies = getCookieCacheDiagnostics(request, { allowPublicSupabaseSession: true });
  if (cookies.unknownCookieCount > 0) return { cacheable: false, reason: "unknown_cookie", ...cookies };
  if (request.headers.has("Authorization")) return { cacheable: false, reason: "authorization", ...cookies };

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return { cacheable: false, reason: "rsc_or_prefetch", ...cookies };
  }

  return { cacheable: true, reason: "public", ...cookies };
}

export function isCacheablePublicApi(request) {
  return getPublicApiCacheDecision(request).cacheable;
}

export function isPublicHtmlPage(request) {
  if (!request || request.method !== "GET" || !request.headers) return false;
  if (!request.headers.get("Accept")?.includes("text/html")) return false;

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return false;
  }

  return CACHEABLE_PUBLIC_PATHS.has(new URL(request.url).pathname);
}

function getCookieCacheDiagnostics(request, { allowPublicSupabaseSession = false } = {}) {
  const cookieHeader = request.headers.get("Cookie");
  const names = cookieHeader?.split(";").map((part) => {
    const separator = part.indexOf("=");
    return (separator < 0 ? part : part.slice(0, separator)).trim();
  }).filter(Boolean) ?? [];
  const hasCloudflareBotCookie = names.some((name) => name.toLowerCase() === "__cf_bm");
  const hasCloudflareChallengeCookie = names.some((name) => name.toLowerCase().startsWith("cf_chl_"));
  const hasCloudflareClearanceCookie = names.some((name) => name.toLowerCase() === "cf_clearance");
  const hasSupabaseSessionCookie = names.some((name) => PUBLIC_SUPABASE_SESSION_COOKIE_NAME.test(name));
  const unknownCookieCount = names.filter((name) => {
    if (NON_PERSONAL_PUBLIC_COOKIE_NAME.test(name)) return false;
    if (allowPublicSupabaseSession && PUBLIC_SUPABASE_SESSION_COOKIE_NAME.test(name)) return false;
    return true;
  }).length;

  return {
    cookieCount: names.length,
    unknownCookieCount,
    hasCloudflareBotCookie,
    hasCloudflareChallengeCookie,
    hasCloudflareClearanceCookie,
    hasSupabaseSessionCookie,
  };
}

export function getPublicPageCacheDecision(request) {
  if (!request || request.method !== "GET" || !request.headers) {
    return { cacheable: false, reason: "invalid_request", ...getCookieCacheDiagnostics({ headers: new Headers() }) };
  }

  const url = new URL(request.url);
  const cookies = getCookieCacheDiagnostics(request, { allowPublicSupabaseSession: url.pathname === "/" });
  if (cookies.unknownCookieCount > 0) return { cacheable: false, reason: "unknown_cookie", ...cookies };
  if (request.headers.has("Authorization")) return { cacheable: false, reason: "authorization", ...cookies };

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-State-Tree") ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return { cacheable: false, reason: "rsc_or_prefetch", ...cookies };
  }

  if (!CACHEABLE_PUBLIC_PATHS.has(url.pathname)) return { cacheable: false, reason: "not_allowlisted", ...cookies };
  return { cacheable: true, reason: "public", ...cookies };
}

export function isCacheablePublicPage(request) {
  return getPublicPageCacheDecision(request).cacheable;
}

const PUBLIC_IMAGE_QUALITIES = new Set(["75", "82"]);
const PUBLIC_IMAGE_SOURCE_PATTERN = /^\/images\/(?!.*(?:\.\.|\\|[?#]))[a-z0-9._/-]+\.(?:avif|gif|jpe?g|png|webp)$/i;

export function isCacheablePublicImage(request) {
  if (!request || request.method !== "GET" || !request.headers) return false;
  // /images assets are public and never personalized by session cookies.
  if (request.headers.has("Authorization")) return false;

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return false;
  }

  const url = new URL(request.url);
  if (url.pathname !== "/_next/image") return false;

  const source = url.searchParams.get("url") || "";
  const width = url.searchParams.get("w") || "";
  const quality = url.searchParams.get("q") || "";

  if (!PUBLIC_IMAGE_SOURCE_PATTERN.test(source)) return false;
  if (!/^[1-9]\d{0,3}$/.test(width) || Number(width) > 3840) return false;
  if (!PUBLIC_IMAGE_QUALITIES.has(quality)) return false;

  return true;
}

const CACHEABLE_MAVIS_ASSETS = new Set([
  "/mavis-offline/index.html",
  "/mavis-offline/app.js",
  "/mavis-offline/search.mjs",
  "/mavis-offline/answer.mjs",
  "/mavis-offline/knowledge.json",
  "/mavis-offline/published-articles.json",
  "/mavis-offline/intake.html",
  "/mavis-offline/intake.js",
  "/mavis-offline/intake-core.mjs",
  "/mavis-offline/contact-channels.mjs",
  "/mavis-offline/mavis-welcome-hero.webp",
  "/mavis-offline/mavis-welcome-hero-420.webp",
  "/mavis-offline/mavis-welcome-hero-780.webp",
]);

export function isCacheableMavisAsset(request) {
  if (!request || request.method !== "GET" || !request.headers) return false;
  if (request.headers.has("Authorization")) return false;
  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) return false;
  return CACHEABLE_MAVIS_ASSETS.has(new URL(request.url).pathname);
}
