import { WorkerEntrypoint } from "cloudflare:workers";
import { default as handler } from "./.open-next/worker.js";
import { getPublicApiCacheDecision, getPublicPageCacheDecision, isCacheableMavisAsset, isCacheablePublicImage, isPublicHtmlPage } from "./src/lib/cache/public-route-policy.mjs";
import { stripNextRouterVaryHeaders } from "./src/lib/cache/public-html-vary.mjs";
import { withPublicImageCacheHeaders } from "./src/lib/cache/optimized-image-headers.mjs";
import { buildCloudflareNetworkTiming, buildIranianMobileNetworkDiagnostic, getIranianMobileCarrierName } from "./src/lib/performance/cloudflare-network-timing.mjs";
import { handleIranianMobileRumRequest, stripPerformanceDiagnosticParam } from "./src/lib/performance/network-rum.mjs";
import { stripPublicTrackingParamsForCache } from "./src/lib/cache/public-tracking-params.mjs";

const CANONICAL_HOST = "vakilahmadmousavi.ir";
const WWW_HOST = "www.vakilahmadmousavi.ir";

function privateNoStoreHeaders(extra = {}) {
  return {
    ...extra,
    "Cache-Control": "private, no-store",
    "Cloudflare-CDN-Cache-Control": "no-store",
  };
}

function redirectToCanonical(request) {
  const target = new URL(request.url);
  target.protocol = "https:";
  target.hostname = CANONICAL_HOST;
  target.port = "";

  return new Response(null, {
    status: 301,
    headers: privateNoStoreHeaders({ Location: target.toString() }),
  });
}

function withCloudflareNetworkTiming(response, request, { setEdgeCacheControl = false } = {}) {
  if (
    request.method !== "GET" ||
    !request.headers.get("Accept")?.includes("text/html") ||
    response.status !== 200 ||
    !response.headers.get("Content-Type")?.toLowerCase().includes("text/html")
  ) {
    return response;
  }

  const headers = new Headers(response.headers);
  const requestUrl = new URL(request.url);
  if (requestUrl.pathname === "/" && requestUrl.searchParams.get("perfdiag") === "1") {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  // Only cache-eligible public pages receive a shared edge-cache policy.
  // Cache-bypassed public HTML still gets per-request network diagnostics below.
  // Shared-cache policy is attached inside OpenNextApp before Workers Cache stores the response.
  // This wrapper only adds per-viewer diagnostics after the cached response is returned.

  const mobileDiagnostic = buildIranianMobileNetworkDiagnostic(request, { status: response.status, headers }, { setEdgeCacheControl });
  if (mobileDiagnostic) console.info("[IR_MOBILE_NETWORK]", mobileDiagnostic);

  const timing = buildCloudflareNetworkTiming(request.cf);
  if (timing) {
    const existing = headers.get("Server-Timing");
    headers.set("Server-Timing", [existing, timing].filter(Boolean).join(", "));
  }

  // Add viewer-specific diagnostics after the cached HTML response is read.
  // This keeps carrier and edge metadata out of the shared cache entry.
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getResponseSetCookieNames(headers) {
  const values = typeof headers.getSetCookie === "function"
    ? headers.getSetCookie()
    : [headers.get("Set-Cookie") || ""];
  return values
    .flatMap((value) => value.split(/,(?=\\s*[^;,=\\s]+=[^;,]*)/))
    .map((value) => value.trim().split("=", 1)[0])
    .filter(Boolean)
    .slice(0, 8);
}

function logIranianMobileHomepageResponse(response, request, mobileCarrier, startedAt) {
  if (
    !mobileCarrier ||
    request.method !== "GET" ||
    new URL(request.url).pathname !== "/" ||
    !request.headers.get("Accept")?.includes("text/html")
  ) {
    return;
  }

  const headers = response.headers;
  const setCookieNames = getResponseSetCookieNames(headers);
  console.info("[IR_MOBILE_HTML_RESPONSE]", JSON.stringify({
    carrier: mobileCarrier,
    asn: Number(request.cf?.asn),
    colo: request.cf?.colo,
    status: response.status,
    responseDurationMs: Math.max(0, Date.now() - startedAt),
    responseContentType: headers.get("Content-Type"),
    responseContentLength: headers.get("Content-Length"),
    responseHasSetCookie: setCookieNames.length > 0,
    responseSetCookieNames: setCookieNames,
    responseCacheStatus: headers.get("CF-Cache-Status"),
    responseAge: headers.get("Age"),
    responseCacheControl: headers.get("Cache-Control"),
    responseCdnCacheControl: headers.get("Cloudflare-CDN-Cache-Control"),
  }));
}

function rejectUnknownHost() {
  return new Response("Misdirected Request", {
    status: 421,
    headers: privateNoStoreHeaders({ "Content-Type": "text/plain; charset=utf-8" }),
  });
}

// The cached entrypoint receives the host as ctx.props, which is part of its cache key.
export class OpenNextApp extends WorkerEntrypoint {
  async fetch(request) {
    if (this.ctx.props?.host !== CANONICAL_HOST) {
      return rejectUnknownHost();
    }

    let response = await handler.fetch(request, this.env, this.ctx);

    if (
      response.status === 200 &&
      response.headers.get("Content-Type")?.toLowerCase().includes("text/html") &&
      getPublicPageCacheDecision(request).cacheable
    ) {
      const headers = new Headers(response.headers);
      // Apply the edge-only freshness policy before this cached entrypoint stores the response.
      stripNextRouterVaryHeaders(headers);
      headers.set("Cloudflare-CDN-Cache-Control", "public, max-age=300, stale-while-revalidate=21600");
      response = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    return isCacheablePublicImage(request)
      ? withPublicImageCacheHeaders(response)
      : response;
  }
}

// This gateway is intentionally uncached. It canonicalizes www before the
// cached OpenNext entrypoint is invoked, preventing cross-host cache reuse.
export default {
  async fetch(request, _env, ctx) {
    const hostname = new URL(request.url).hostname.toLowerCase();

    if (hostname === WWW_HOST) {
      return redirectToCanonical(request);
    }
    if (hostname !== CANONICAL_HOST) {
      return rejectUnknownHost();
    }

    if (new URL(request.url).pathname === "/_edge/rum") {
      return handleIranianMobileRumRequest(request);
    }

    const cacheRequest = stripPublicTrackingParamsForCache(stripPerformanceDiagnosticParam(request));
    const app = ctx.exports.OpenNextApp({ props: { host: hostname } });
    const mobileCarrier = getIranianMobileCarrierName(request.cf?.asn);
    const isIranianMobileRequest = Boolean(mobileCarrier);
    const isRscRequest =
      request.headers.get("RSC") === "1" ||
      request.headers.has("Next-Router-Prefetch") ||
      request.headers.has("Next-Router-Segment-Prefetch");

    if (isRscRequest) {
      const response = await app.fetch(request, { cache: "no-store" });
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.set("Cloudflare-CDN-Cache-Control", "no-store");

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }


    if (isCacheableMavisAsset(request)) {
      // Public offline-first MAVIS assets are safe to share at the edge; keep the CDN TTL short for prompt releases.
      return app.fetch(request, {
        cf: {
          cacheControl: "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
        },
      });
    }

    if (isCacheablePublicImage(request)) {
      // The optimizer only reads public local images. Workers Cache honors the
      // image response's Vary: Accept header to keep format variants isolated.
      return app.fetch(cacheRequest, {
        cf: {
          cacheControl: "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400",
        },
      });
    }

    const publicApiCacheDecision = getPublicApiCacheDecision(request);
    const isIranianMobileSocialLinksRequest =
      isIranianMobileRequest &&
      request.method === "GET" &&
      new URL(request.url).pathname === "/api/social-links";

    if (isIranianMobileSocialLinksRequest) {
      console.info("[IR_MOBILE_API_CACHE_DECISION]", JSON.stringify({
        carrier: mobileCarrier,
        asn: Number(request.cf.asn),
        colo: request.cf.colo,
        cacheable: publicApiCacheDecision.cacheable,
        reason: publicApiCacheDecision.reason,
        cookieCount: publicApiCacheDecision.cookieCount,
        unknownCookieCount: publicApiCacheDecision.unknownCookieCount,
        hasCloudflareBotCookie: publicApiCacheDecision.hasCloudflareBotCookie,
        hasCloudflareChallengeCookie: publicApiCacheDecision.hasCloudflareChallengeCookie,
        hasCloudflareClearanceCookie: publicApiCacheDecision.hasCloudflareClearanceCookie,
        hasSupabaseSessionCookie: publicApiCacheDecision.hasSupabaseSessionCookie,
        hasAuthorization: request.headers.has("Authorization"),
        hasRscHeader: request.headers.get("RSC") === "1",
        hasPrefetchHeader: request.headers.has("Next-Router-Prefetch") || request.headers.has("Next-Router-Segment-Prefetch"),
      }));
      const response = publicApiCacheDecision.cacheable
        ? await app.fetch(request)
        : await app.fetch(request, { cache: "no-store" });
      const responseHeaders = response.headers;
      const vary = responseHeaders.get("Vary") || "";
      console.info("[IR_MOBILE_API_RESPONSE]", JSON.stringify({
        carrier: mobileCarrier,
        asn: Number(request.cf.asn),
        colo: request.cf.colo,
        status: response.status,
        responseHasSetCookie: responseHeaders.has("Set-Cookie"),
        responseVaryCookie: /(?:^|,)\s*cookie\s*(?:,|$)/i.test(vary),
        responseCacheControlPublic: /\bpublic\b/i.test(responseHeaders.get("Cache-Control") || ""),
        responseCacheControlNoStore: /\bno-store\b/i.test(responseHeaders.get("Cache-Control") || ""),
        responseCdnCacheControlPublic: /\bpublic\b/i.test(responseHeaders.get("Cloudflare-CDN-Cache-Control") || ""),
      }));
      return response;
    }

    if (publicApiCacheDecision.cacheable) {
      // The route's own public max-age and stale-while-revalidate headers control
      // successful responses; no-store fallbacks remain uncached automatically.
      return app.fetch(request);
    }

    const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest);
    if (
      mobileCarrier &&
      request.method === "GET" &&
      new URL(request.url).pathname === "/" &&
      request.headers.get("Accept")?.includes("text/html")
    ) {
      console.info("[IR_MOBILE_CACHE_DECISION]", JSON.stringify({
        carrier: mobileCarrier,
        asn: Number(request.cf.asn),
        colo: request.cf.colo,
        cacheable: publicPageCacheDecision.cacheable,
        reason: publicPageCacheDecision.reason,
        cookieCount: publicPageCacheDecision.cookieCount,
        unknownCookieCount: publicPageCacheDecision.unknownCookieCount,
        hasCloudflareBotCookie: publicPageCacheDecision.hasCloudflareBotCookie,
        hasCloudflareChallengeCookie: publicPageCacheDecision.hasCloudflareChallengeCookie,
        hasCloudflareClearanceCookie: publicPageCacheDecision.hasCloudflareClearanceCookie,
        hasSupabaseSessionCookie: publicPageCacheDecision.hasSupabaseSessionCookie,
        hasAuthorization: request.headers.has("Authorization"),
        hasRscHeader: request.headers.get("RSC") === "1",
        hasPrefetchHeader: request.headers.has("Next-Router-Prefetch") || request.headers.has("Next-Router-Segment-Prefetch"),
      }));
    }

    if (publicPageCacheDecision.cacheable) {
      // Keep explicitly public HTML fresh for five minutes, then serve stale content
      // while refreshing it in the background for up to six hours. Deployments
      // isolate cache versions and the release workflow purges the public edge cache.
      const responseStartedAt = Date.now();
      const response = await app.fetch(cacheRequest, {
        cf: {
          cacheControl: "public, max-age=300, stale-while-revalidate=21600",
        },
      });
      logIranianMobileHomepageResponse(response, request, mobileCarrier, responseStartedAt);
      return withCloudflareNetworkTiming(response, request, { setEdgeCacheControl: true });
    }

    // Everything else bypasses the inner entrypoint cache by default.
    // Allowlisted public HTML still receives per-request network diagnostics,
    // even when a session cookie or Authorization header correctly bypasses cache.
    const responseStartedAt = Date.now();
    const response = await app.fetch(request, { cache: "no-store" });
    logIranianMobileHomepageResponse(response, request, mobileCarrier, responseStartedAt);
    return isPublicHtmlPage(request)
      ? withCloudflareNetworkTiming(response, request)
      : response;
  },
};
