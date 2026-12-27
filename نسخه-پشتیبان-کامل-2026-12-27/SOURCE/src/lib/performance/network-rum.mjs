import { getIranianMobileCarrierName } from "./cloudflare-network-timing.mjs";

const ALLOWED_PROTOCOLS = new Set(["HTTP/1.1", "HTTP/2", "HTTP/3"]);
const ALLOWED_PAGE_TYPES = new Set(["home"]);
const MAX_BODY_BYTES = 4096;
const MAX_SLOW_RESOURCES = 4;
const ALLOWED_EXTERNAL_RESOURCE_HOSTS = new Set([
  "challenges.cloudflare.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "www.googletagmanager.com",
  "www.google-analytics.com",
]);
const ALLOWED_RESOURCE_TYPES = new Set(["img", "script", "link", "fetch", "xmlhttprequest", "css", "iframe", "beacon", "other"]);

function safeMetric(value, max = 120000) {
  return Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value) : null;
}

function safeDecimal(value, max = 5) {
  return Number.isFinite(value) && value >= 0 && value <= max
    ? Math.round(value * 1000) / 1000
    : null;
}

function safeColo(value) {
  return typeof value === "string" && /^[A-Z]{3}$/.test(value) ? value : null;
}

function safeProtocol(value) {
  return typeof value === "string" && ALLOWED_PROTOCOLS.has(value) ? value : null;
}

function sanitizeSlowResources(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_SLOW_RESOURCES).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const host = entry.host === "self"
      ? "self"
      : (ALLOWED_EXTERNAL_RESOURCE_HOSTS.has(entry.host) ? entry.host : null);
    if (!host) return [];

    let path = null;
    if (host === "self") {
      if (
        typeof entry.path !== "string" ||
        !entry.path.startsWith("/") ||
        entry.path.length > 160 ||
        /[?#\\]/.test(entry.path) ||
        entry.path === "/_edge/rum" ||
        entry.path.startsWith("/cdn-cgi/challenge-platform/")
      ) return [];
      path = entry.path;
    } else if (entry.path !== null && entry.path !== undefined) {
      return [];
    }

    const durationMs = safeMetric(entry.durationMs);
    const status = safeMetric(entry.status, 599);
    if (durationMs === null || (durationMs < 250 && (status === null || status < 400))) return [];

    return [{
      host,
      path,
      type: ALLOWED_RESOURCE_TYPES.has(entry.type) ? entry.type : "other",
      durationMs,
      transferBytes: safeMetric(entry.transferBytes, 20000000),
      status,
    }];
  }).sort((left, right) => right.durationMs - left.durationMs).slice(0, MAX_SLOW_RESOURCES);
}

export function stripPerformanceDiagnosticParam(request) {
  if (!request || request.method !== "GET") return request;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return request;
  }

  if (url.pathname !== "/" || url.searchParams.get("perfdiag") !== "1") return request;

  url.searchParams.delete("perfdiag");
  return new Request(url.toString(), request);
}

export function sanitizePerformanceRumPayload(payload) {
  if (!payload || typeof payload !== "object" || payload.v !== 1) return null;
  if (!ALLOWED_PAGE_TYPES.has(payload.pageType) || !payload.metrics || typeof payload.metrics !== "object") {
    return null;
  }

  const source = payload.metrics;
  const metrics = {
    lcpMs: safeMetric(source.lcpMs),
    fcpMs: safeMetric(source.fcpMs),
    ttfbMs: safeMetric(source.ttfbMs),
    documentResponseEndMs: safeMetric(source.documentResponseEndMs),
    documentDomContentLoadedMs: safeMetric(source.documentDomContentLoadedMs),
    documentLoadEventMs: safeMetric(source.documentLoadEventMs),
    documentTransferBytes: safeMetric(source.documentTransferBytes, 20000000),
    documentDecodedBytes: safeMetric(source.documentDecodedBytes, 20000000),
    resourceCount: safeMetric(source.resourceCount, 2000),
    resourceErrorCount: safeMetric(source.resourceErrorCount, 2000),
    dnsMs: safeMetric(source.dnsMs, 30000),
    connectMs: safeMetric(source.connectMs, 30000),
    tlsMs: safeMetric(source.tlsMs, 30000),
    inpMs: safeMetric(source.inpMs),
    cls: safeDecimal(source.cls),
    lcpResourceLoadDelayMs: safeMetric(source.lcpResourceLoadDelayMs),
    lcpResourceDurationMs: safeMetric(source.lcpResourceDurationMs),
    lcpElementRenderDelayMs: safeMetric(source.lcpElementRenderDelayMs),
    lcpTransferBytes: safeMetric(source.lcpTransferBytes, 20000000),
    contactDataRequestMs: safeMetric(source.contactDataRequestMs),
    contactDataTtfbMs: safeMetric(source.contactDataTtfbMs),
    contactDataDownloadMs: safeMetric(source.contactDataDownloadMs),
    contactDataTransferBytes: safeMetric(source.contactDataTransferBytes, 20000000),
    contactDataResponseStatus: safeMetric(source.contactDataResponseStatus, 599),
    lcpElement: typeof source.lcpElement === "string" && /^[A-Z]{1,10}$/.test(source.lcpElement)
      ? source.lcpElement
      : null,
    lcpResourceType: ["image", "text", "other"].includes(source.lcpResourceType)
      ? source.lcpResourceType
      : null,
    cloudflareChallengeScriptCount: safeMetric(source.cloudflareChallengeScriptCount, 10),
    cloudflareChallengeScriptResourceMs: safeMetric(source.cloudflareChallengeScriptResourceMs),
    cloudflareChallengeScriptBytes: safeMetric(source.cloudflareChallengeScriptBytes, 20000000),
    cloudflareChallengeScriptStartMs: safeMetric(source.cloudflareChallengeScriptStartMs),
    cloudflareChallengeScriptEndMs: safeMetric(source.cloudflareChallengeScriptEndMs),
    longTaskCount: safeMetric(source.longTaskCount, 100),
    longTaskTotalMs: safeMetric(source.longTaskTotalMs),
    longTaskMaxMs: safeMetric(source.longTaskMaxMs),
  };

  const sourceNetwork = payload.network && typeof payload.network === "object" ? payload.network : {};
  const pageNetwork = {
    asn: safeMetric(sourceNetwork.carrier_asn, 4294967295),
    colo: safeColo(sourceNetwork.edge_colo),
    protocol: safeProtocol(sourceNetwork.transport_protocol),
    rttMs: safeMetric(sourceNetwork.client_rtt_ms, 60000),
    deliveryRateBytesPerSecond: safeMetric(sourceNetwork.delivery_rate_bytes_per_second ?? sourceNetwork.delivery_rate_bps, 1000000000),
  };

  if (metrics.lcpMs === null && metrics.ttfbMs === null) return null;

  return {
    pageType: "home",
    metrics,
    pageNetwork,
    slowResources: sanitizeSlowResources(payload.slowResources),
  };
}

export function buildIranianMobileRumDiagnostic(cf, payload) {
  const asn = Number(cf?.asn);
  const carrier = getIranianMobileCarrierName(asn);
  if (!carrier || cf?.country !== "IR") return null;

  const sanitized = sanitizePerformanceRumPayload(payload);
  if (!sanitized) return null;

  const pageNetwork = sanitized.pageNetwork;
  return JSON.stringify({
    carrier,
    asn,
    country: "IR",
    beaconColo: safeColo(cf.colo),
    beaconProtocol: safeProtocol(cf.httpProtocol),
    beaconTcpRttMs: safeMetric(cf.clientTcpRtt, 60000),
    beaconQuicRttMs: safeMetric(cf.clientQuicRtt, 60000),
    beaconDeliveryRateBytesPerSecond: safeMetric(cf.edgeL4?.deliveryRate, 1000000000),
    pageNetwork,
    pageAsnMatches: pageNetwork.asn === null ? null : pageNetwork.asn === asn,
    slowResources: sanitized.slowResources,
    ...sanitized.metrics,
  });
}

export async function handleIranianMobileRumRequest(request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Cloudflare-CDN-Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8",
  };

  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  if (request.headers.get("Origin") !== "https://vakilahmadmousavi.ir") {
    return new Response(null, { status: 204, headers });
  }
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return new Response(null, { status: 415, headers });
  }

  const contentLengthHeader = request.headers.get("Content-Length");
  const contentLength = contentLengthHeader === null ? null : Number(contentLengthHeader);
  if (contentLength !== null && (!Number.isFinite(contentLength) || contentLength > MAX_BODY_BYTES)) {
    return new Response(null, { status: 413, headers });
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return new Response(null, { status: 204, headers });
  }

  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers });
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 204, headers });
  }

  const diagnostic = buildIranianMobileRumDiagnostic(request.cf, payload);
  if (diagnostic) {
    const record = JSON.parse(diagnostic);
    const summary = {
      carrier: record.carrier,
      asn: record.asn,
      lcpMs: record.lcpMs,
      ttfbMs: record.ttfbMs,
      lcpTransferBytes: record.lcpTransferBytes,
      cloudflareChallengeScriptCount: record.cloudflareChallengeScriptCount,
      longTaskMaxMs: record.longTaskMaxMs,
    };
    const network = {
      carrier: record.carrier,
      asn: record.asn,
      beaconColo: record.beaconColo,
      beaconProtocol: record.beaconProtocol,
      beaconTcpRttMs: record.beaconTcpRttMs,
      beaconQuicRttMs: record.beaconQuicRttMs,
      beaconDeliveryRateBytesPerSecond: record.beaconDeliveryRateBytesPerSecond,
      pageNetwork: record.pageNetwork,
      pageAsnMatches: record.pageAsnMatches,
    };
    const lcp = {
      carrier: record.carrier,
      asn: record.asn,
      lcpMs: record.lcpMs,
      fcpMs: record.fcpMs,
      ttfbMs: record.ttfbMs,
      dnsMs: record.dnsMs,
      connectMs: record.connectMs,
      tlsMs: record.tlsMs,
      inpMs: record.inpMs,
      cls: record.cls,
      lcpResourceLoadDelayMs: record.lcpResourceLoadDelayMs,
      lcpResourceDurationMs: record.lcpResourceDurationMs,
      lcpElementRenderDelayMs: record.lcpElementRenderDelayMs,
      lcpTransferBytes: record.lcpTransferBytes,
      lcpElement: record.lcpElement,
      lcpResourceType: record.lcpResourceType,
    };
    const document = {
      carrier: record.carrier,
      asn: record.asn,
      documentResponseEndMs: record.documentResponseEndMs,
      documentDomContentLoadedMs: record.documentDomContentLoadedMs,
      documentLoadEventMs: record.documentLoadEventMs,
      documentTransferBytes: record.documentTransferBytes,
      documentDecodedBytes: record.documentDecodedBytes,
      resourceCount: record.resourceCount,
      resourceErrorCount: record.resourceErrorCount,
    };
    const challenge = {
      carrier: record.carrier,
      asn: record.asn,
      cloudflareChallengeScriptCount: record.cloudflareChallengeScriptCount,
      cloudflareChallengeScriptResourceMs: record.cloudflareChallengeScriptResourceMs,
      cloudflareChallengeScriptBytes: record.cloudflareChallengeScriptBytes,
      cloudflareChallengeScriptStartMs: record.cloudflareChallengeScriptStartMs,
      cloudflareChallengeScriptEndMs: record.cloudflareChallengeScriptEndMs,
      longTaskCount: record.longTaskCount,
      longTaskTotalMs: record.longTaskTotalMs,
      longTaskMaxMs: record.longTaskMaxMs,
      contactDataRequestMs: record.contactDataRequestMs,
      contactDataTtfbMs: record.contactDataTtfbMs,
      contactDataDownloadMs: record.contactDataDownloadMs,
      contactDataTransferBytes: record.contactDataTransferBytes,
      contactDataResponseStatus: record.contactDataResponseStatus,
    };
    console.info("[IR_MOBILE_RUM]", JSON.stringify(summary));
    console.info("[IR_MOBILE_RUM_NETWORK]", JSON.stringify(network));
    console.info("[IR_MOBILE_RUM_LCP]", JSON.stringify(lcp));
    console.info("[IR_MOBILE_RUM_DOCUMENT]", JSON.stringify(document));
    console.info("[IR_MOBILE_RUM_CHALLENGE]", JSON.stringify(challenge));
    if (record.slowResources.length) {
      console.info("[IR_MOBILE_RUM_RESOURCES]", JSON.stringify({
        carrier: record.carrier,
        asn: record.asn,
        slowResources: record.slowResources,
      }));
    }
  }

  return new Response(null, { status: 204, headers });
}
