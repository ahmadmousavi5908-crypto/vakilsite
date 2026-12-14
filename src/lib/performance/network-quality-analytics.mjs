const ALLOWED_PROTOCOLS = new Set(["HTTP/1.1", "HTTP/2", "HTTP/3"]);
const SAFE_COLO = /^[A-Z]{3}$/;
const SAFE_INTEGER = /^\d{1,12}$/;

function readSafeInteger(value) {
  if (typeof value !== "string" || !SAFE_INTEGER.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseCloudflareNetworkTiming(entries) {
  if (!Array.isArray(entries)) return null;
  const entry = entries.find((item) => item?.name === "cfnet" && typeof item.description === "string");
  if (!entry) return null;

  const values = new Map();
  for (const part of entry.description.split("|")) {
    const separator = part.indexOf("=");
    if (separator <= 0) continue;
    values.set(part.slice(0, separator), part.slice(separator + 1));
  }

  const asn = readSafeInteger(values.get("asn"));
  const colo = values.get("colo");
  const protocol = values.get("proto");
  const rtt = readSafeInteger(values.get("tcp")) ?? readSafeInteger(values.get("quic"));
  const deliveryRate = readSafeInteger(values.get("rate"));

  const result = {};
  if (asn !== null) result.carrier_asn = asn;
  if (typeof colo === "string" && SAFE_COLO.test(colo)) result.edge_colo = colo;
  if (typeof protocol === "string" && ALLOWED_PROTOCOLS.has(protocol)) result.transport_protocol = protocol;
  if (rtt !== null) result.client_rtt_ms = rtt;
  if (deliveryRate !== null) result.delivery_rate_bps = deliveryRate;

  return Object.keys(result).length ? result : null;
}


function safeDuration(value, max = 120000) {
  return Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value) : null;
}

function safeTagName(value) {
  return typeof value === "string" && /^[A-Za-z]{1,10}$/.test(value) ? value.toUpperCase() : null;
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
      dnsMs: safeDuration(navigationEntry?.domainLookupEnd - navigationEntry?.domainLookupStart, 30000),
      connectMs: safeDuration(navigationEntry?.connectEnd - navigationEntry?.connectStart, 30000),
      tlsMs: tlsStart === null ? null : safeDuration(navigationEntry.connectEnd - tlsStart, 30000),
      inpMs: inpDuration > 0 ? safeDuration(inpDuration) : null,
      cls: Number.isFinite(clsValue) ? Math.round(clsValue * 1000) / 1000 : null,
      lcpResourceLoadDelayMs: safeDuration(lcpLoadDelayMs),
      lcpResourceDurationMs: safeDuration(lcpResource?.duration),
      lcpElementRenderDelayMs: safeDuration(lcpRenderDelayMs),
      lcpTransferBytes: safeDuration(lcpResource?.transferSize, 20000000),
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
  };
}

export function startNetworkPerformanceDiagnostics() {
  if (typeof window === "undefined" || typeof document === "undefined") return undefined;
  if (window.location.pathname !== "/" || new URLSearchParams(window.location.search).get("perfdiag") !== "1") {
    return undefined;
  }
  if (window.navigator?.doNotTrack === "1" || window.navigator?.globalPrivacyControl === true) {
    return undefined;
  }

  const performanceApi = window.performance;
  if (!performanceApi || typeof window.fetch !== "function") return undefined;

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
