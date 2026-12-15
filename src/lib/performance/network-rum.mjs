import { getIranianMobileCarrierName } from "./cloudflare-network-timing.mjs";

const ALLOWED_PROTOCOLS = new Set(["HTTP/1.1", "HTTP/2", "HTTP/3"]);
const ALLOWED_PAGE_TYPES = new Set(["home"]);
const MAX_BODY_BYTES = 2048;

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
    deliveryRateBps: safeMetric(sourceNetwork.delivery_rate_bps, 1000000000),
  };

  if (metrics.lcpMs === null && metrics.ttfbMs === null) return null;

  return {
    pageType: "home",
    metrics,
    pageNetwork,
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
    beaconDeliveryRateBps: safeMetric(cf.edgeL4?.deliveryRate, 1000000000),
    pageNetwork,
    pageAsnMatches: pageNetwork.asn === null ? null : pageNetwork.asn === asn,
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
  if (diagnostic) console.info("[IR_MOBILE_RUM]", diagnostic);

  return new Response(null, { status: 204, headers });
}
