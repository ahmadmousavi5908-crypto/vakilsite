import { parseCloudflareNetworkTiming } from "./client-network-timing.mjs";
import { getIranianMobileCarrierName } from "./cloudflare-network-timing.mjs";
export { parseCloudflareNetworkTiming } from "./client-network-timing.mjs";

function safeDuration(value, max = 120000) {
  return Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value) : null;
}

function safeTagName(value) {
  return typeof value === "string" && /^[A-Za-z]{1,10}$/.test(value) ? value.toUpperCase() : null;
}

const ALLOWED_EXTERNAL_RESOURCE_HOSTS = new Set([
  "challenges.cloudflare.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "www.googletagmanager.com",
  "www.google-analytics.com",
]);
const ALLOWED_RESOURCE_TYPES = new Set(["img", "script", "link", "fetch", "xmlhttprequest", "css", "iframe", "beacon"]);

function buildSlowResourceDiagnostics(resourceEntries, navigationEntry) {
  let pageOrigin = null;
  try {
    pageOrigin = new URL(navigationEntry?.name).origin;
  } catch {
    return [];
  }

  return resourceEntries
    .map((entry) => {
      if (typeof entry?.name !== "string") return null;
      let url;
      try {
        url = new URL(entry.name, pageOrigin);
      } catch {
        return null;
      }

      let host;
      let path = null;
      if (url.origin === pageOrigin) {
        if (url.pathname === "/_edge/rum" || url.pathname.startsWith("/cdn-cgi/challenge-platform/")) return null;
        host = "self";
        path = url.pathname.slice(0, 160);
      } else {
        if (!ALLOWED_EXTERNAL_RESOURCE_HOSTS.has(url.hostname)) return null;
        host = url.hostname;
      }

      const durationMs = safeDuration(entry.duration);
      const status = safeDuration(entry.responseStatus, 599);
      if (durationMs === null || (durationMs < 250 && (status === null || status < 400))) return null;

      return {
        host,
        path,
        type: typeof entry.initiatorType === "string" && ALLOWED_RESOURCE_TYPES.has(entry.initiatorType.toLowerCase())
          ? entry.initiatorType.toLowerCase()
          : "other",
        durationMs,
        transferBytes: safeDuration(entry.transferSize, 20000000),
        status,
      };
    })
    .filter(Boolean)
    .sort((left, right) => right.durationMs - left.durationMs)
    .slice(0, 4);
}

export function buildBrowserPerformancePayload({
  navigationEntry = null,
  lcpEntry = null,
  paintEntries = [],
  layoutShiftEntries = [],
  eventEntries = [],
  longTaskEntries = [],
  resourceEntries = [],
} = {}) {
  const lcpResource = lcpEntry?.url
    ? resourceEntries.filter((entry) => entry?.name === lcpEntry.url).at(-1)
    : null;
  const socialLinksResource = resourceEntries
    .filter((entry) => typeof entry?.name === "string" && /\/api\/social-links(?:\?|$)/.test(entry.name))
    .at(-1);
  const inpDuration = eventEntries.reduce((maximum, entry) => {
    if (!Number.isFinite(entry?.interactionId) || entry.interactionId <= 0) return maximum;
    return Math.max(maximum, Number.isFinite(entry.duration) ? entry.duration : 0);
  }, 0);
  const layoutShifts = [...layoutShiftEntries]
    .filter((entry) => !entry?.hadRecentInput && Number.isFinite(entry?.startTime) && Number.isFinite(entry?.value))
    .sort((left, right) => left.startTime - right.startTime);
  let clsValue = 0;
  let sessionValue = 0;
  let sessionStart = null;
  let lastShiftTime = null;

  for (const entry of layoutShifts) {
    if (
      sessionStart === null ||
      entry.startTime - lastShiftTime >= 1000 ||
      entry.startTime - sessionStart >= 5000
    ) {
      sessionStart = entry.startTime;
      sessionValue = entry.value;
    } else {
      sessionValue += entry.value;
    }

    lastShiftTime = entry.startTime;
    clsValue = Math.max(clsValue, sessionValue);
  }
  const resourceErrorCount = resourceEntries.filter((entry) => Number.isFinite(entry?.responseStatus) && entry.responseStatus >= 400).length;
  const challengeScriptEntries = resourceEntries.filter((entry) => (
    typeof entry?.name === "string" &&
    entry.name.includes("/cdn-cgi/challenge-platform/")
  ));
  const challengeScriptDurationMs = challengeScriptEntries.reduce(
    (total, entry) => total + (Number.isFinite(entry?.duration) && entry.duration > 0 ? entry.duration : 0),
    0,
  );
  const challengeScriptTransferBytes = challengeScriptEntries.reduce(
    (total, entry) => total + (Number.isFinite(entry?.transferSize) && entry.transferSize > 0 ? entry.transferSize : 0),
    0,
  );
  const challengeScriptStartMs = challengeScriptEntries.length
    ? Math.min(...challengeScriptEntries.map((entry) => entry.startTime).filter(Number.isFinite))
    : null;
  const challengeScriptEndMs = challengeScriptEntries.length
    ? Math.max(...challengeScriptEntries.map((entry) => entry.responseEnd).filter(Number.isFinite))
    : null;
  const lcpResourceStartMs = Number.isFinite(lcpResource?.startTime) ? lcpResource.startTime : null;
  const lcpResourceEndMs = Number.isFinite(lcpResource?.responseEnd)
    ? lcpResource.responseEnd
    : (Number.isFinite(lcpResourceStartMs) && Number.isFinite(lcpResource?.duration)
      ? lcpResourceStartMs + lcpResource.duration
      : null);
  const lcpLoadDelayMs = lcpResourceStartMs !== null && Number.isFinite(navigationEntry?.responseStart)
    ? Math.max(0, lcpResourceStartMs - navigationEntry.responseStart)
    : null;
  const lcpRenderDelayMs = lcpResourceEndMs !== null && Number.isFinite(lcpEntry?.startTime)
    ? Math.max(0, lcpEntry.startTime - lcpResourceEndMs)
    : null;
  const longTaskDurations = longTaskEntries
    .map((entry) => entry?.duration)
    .filter((duration) => Number.isFinite(duration) && duration >= 50);
  const longTaskTotalMs = longTaskDurations.reduce((total, duration) => total + duration, 0);
  const longTaskMaxMs = longTaskDurations.length ? Math.max(...longTaskDurations) : null;
  const fcpEntry = paintEntries.find((entry) => entry?.name === "first-contentful-paint");
  const tlsStart = Number.isFinite(navigationEntry?.secureConnectionStart)
    && navigationEntry.secureConnectionStart > 0
    ? navigationEntry.secureConnectionStart
    : null;

  return {
    v: 1,
    pageType: "home",
    metrics: {
      lcpMs: safeDuration(lcpEntry?.startTime),
      fcpMs: safeDuration(fcpEntry?.startTime),
      ttfbMs: safeDuration(navigationEntry?.responseStart - navigationEntry?.requestStart),
      documentResponseEndMs: safeDuration(navigationEntry?.responseEnd),
      documentDomContentLoadedMs: safeDuration(navigationEntry?.domContentLoadedEventEnd),
      documentLoadEventMs: safeDuration(navigationEntry?.loadEventEnd),
      documentTransferBytes: safeDuration(navigationEntry?.transferSize, 20000000),
      documentDecodedBytes: safeDuration(navigationEntry?.decodedBodySize, 20000000),
      resourceCount: safeDuration(resourceEntries.length, 2000),
      resourceErrorCount: safeDuration(resourceErrorCount, 2000),
      dnsMs: safeDuration(navigationEntry?.domainLookupEnd - navigationEntry?.domainLookupStart, 30000),
      connectMs: safeDuration(navigationEntry?.connectEnd - navigationEntry?.connectStart, 30000),
      tlsMs: tlsStart === null ? null : safeDuration(navigationEntry.connectEnd - tlsStart, 30000),
      inpMs: inpDuration > 0 ? safeDuration(inpDuration) : null,
      cls: Number.isFinite(clsValue) ? Math.round(clsValue * 1000) / 1000 : null,
      lcpResourceLoadDelayMs: safeDuration(lcpLoadDelayMs),
      lcpResourceDurationMs: safeDuration(lcpResource?.duration),
      lcpElementRenderDelayMs: safeDuration(lcpRenderDelayMs),
      lcpTransferBytes: safeDuration(lcpResource?.transferSize, 20000000),
      contactDataRequestMs: safeDuration(socialLinksResource?.duration),
      contactDataTtfbMs: safeDuration(socialLinksResource?.responseStart - socialLinksResource?.requestStart),
      contactDataDownloadMs: safeDuration(socialLinksResource?.responseEnd - socialLinksResource?.responseStart),
      contactDataTransferBytes: safeDuration(socialLinksResource?.transferSize, 20000000),
      contactDataResponseStatus: safeDuration(socialLinksResource?.responseStatus, 599),
      lcpElement: safeTagName(lcpEntry?.element?.tagName),
      lcpResourceType: lcpEntry?.url ? "image" : "text",
      cloudflareChallengeScriptCount: safeDuration(Math.min(challengeScriptEntries.length, 10), 10),
      cloudflareChallengeScriptResourceMs: safeDuration(challengeScriptDurationMs),
      cloudflareChallengeScriptBytes: safeDuration(challengeScriptTransferBytes, 20000000),
      cloudflareChallengeScriptStartMs: safeDuration(challengeScriptStartMs),
      cloudflareChallengeScriptEndMs: safeDuration(challengeScriptEndMs),
      longTaskCount: safeDuration(Math.min(longTaskDurations.length, 100), 100),
      longTaskTotalMs: safeDuration(longTaskTotalMs),
      longTaskMaxMs: safeDuration(longTaskMaxMs),
    },
    network: parseCloudflareNetworkTiming(navigationEntry?.serverTiming),
    slowResources: buildSlowResourceDiagnostics(resourceEntries, navigationEntry),
  };
}

export function startNetworkPerformanceDiagnostics() {
  if (typeof window === "undefined" || typeof document === "undefined") return undefined;
  if (window.location.pathname !== "/") return undefined;
  if (window.navigator?.doNotTrack === "1" || window.navigator?.globalPrivacyControl === true) {
    return undefined;
  }

  const performanceApi = window.performance;
  if (!performanceApi || typeof window.fetch !== "function") return undefined;
  const navigationEntry = performanceApi.getEntriesByType("navigation")[0] ?? null;
  const network = parseCloudflareNetworkTiming(navigationEntry?.serverTiming);
  if (!getIranianMobileCarrierName(network?.carrier_asn)) return undefined;

  let lcpEntry = null;
  let lcpStableTimer = null;
  let fallbackTimer = null;
  const layoutShiftEntries = [];
  const eventEntries = [];
  const longTaskEntries = [];
  const observers = [];
  let sent = false;

  const clearTimers = () => {
    if (lcpStableTimer !== null) window.clearTimeout(lcpStableTimer);
    if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    lcpStableTimer = null;
    fallbackTimer = null;
  };

  const send = () => {
    if (sent) return;
    clearTimers();

    const navigationEntry = performanceApi.getEntriesByType("navigation")[0] ?? null;
    const payload = buildBrowserPerformancePayload({
      navigationEntry,
      lcpEntry,
      paintEntries: performanceApi.getEntriesByType("paint"),
      layoutShiftEntries,
      eventEntries,
      longTaskEntries,
      resourceEntries: performanceApi.getEntriesByType("resource"),
    });
    if (payload.metrics.lcpMs === null && payload.metrics.ttfbMs === null) return;

    sent = true;
    void window.fetch("/_edge/rum", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      keepalive: true,
      cache: "no-store",
      mode: "same-origin",
      redirect: "error",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
    observers.forEach((observer) => observer.disconnect());
  };

  const observe = (type, options, onEntries) => {
    const Observer = window.PerformanceObserver;
    if (typeof Observer !== "function") return;
    if (Array.isArray(Observer.supportedEntryTypes) && !Observer.supportedEntryTypes.includes(type)) return;

    try {
      const observer = new Observer((list) => onEntries(list.getEntries()));
      observer.observe(options);
      observers.push(observer);
    } catch {}
  };

  observe("largest-contentful-paint", { type: "largest-contentful-paint", buffered: true }, (entries) => {
    if (!entries.length || sent) return;
    lcpEntry = entries[entries.length - 1];
    if (lcpStableTimer !== null) window.clearTimeout(lcpStableTimer);
    lcpStableTimer = window.setTimeout(send, 2500);
  });
  observe("layout-shift", { type: "layout-shift", buffered: true }, (entries) => {
    layoutShiftEntries.push(...entries);
  });
  observe("event", { type: "event", buffered: true, durationThreshold: 40 }, (entries) => {
    eventEntries.push(...entries);
  });
  observe("longtask", { type: "longtask", buffered: true }, (entries) => {
    longTaskEntries.push(...entries);
  });

  fallbackTimer = window.setTimeout(send, 30000);
  const onPageHide = () => send();
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") send();
  };

  window.addEventListener("pagehide", onPageHide, { once: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    clearTimers();
    window.removeEventListener("pagehide", onPageHide);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (!sent) send();
    observers.forEach((observer) => observer.disconnect());
  };
}
