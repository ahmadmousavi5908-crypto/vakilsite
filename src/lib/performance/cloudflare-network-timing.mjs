const safeInteger = (value) => Number.isFinite(value) && value >= 0
  ? String(Math.round(value))
  : null;

const safeToken = (value, pattern, fallback = null) =>
  typeof value === "string" && pattern.test(value) ? value : fallback;

export function buildCloudflareNetworkTiming(cf) {
  if (!cf || typeof cf !== "object") return null;

  const fields = [
    ["asn", safeInteger(cf.asn)],
    ["proto", safeToken(cf.httpProtocol, /^HTTP\/(?:1\.1|2|3)$/)],
    ["org", typeof cf.asOrganization === "string" && cf.asOrganization.length && !/[\r\n]/.test(cf.asOrganization)
      ? encodeURIComponent(cf.asOrganization.slice(0, 96))
      : null],
    ["colo", safeToken(cf.colo, /^[A-Z]{3}$/)],
    ["country", safeToken(cf.country, /^[A-Z]{2}$/)],
    ["tcp", safeInteger(cf.clientTcpRtt)],
    ["quic", safeInteger(cf.clientQuicRtt)],
    ["rateBytesPerSecond", safeInteger(cf.edgeL4?.deliveryRate)],
  ].filter(([, value]) => value !== null);

  if (fields.length === 0) return null;

  return `cfnet;desc="${fields.map(([key, value]) => `${key}=${value}`).join("|")}"`;
}


const IRANIAN_MOBILE_CARRIERS = new Map([
  [197207, "MCI"],
  [43358, "MCI"],
  [44244, "IRANCELL"],
  [57218, "RIGHTEL"],
  [62140, "RIGHTEL"],
]);

export function getIranianMobileCarrierName(asn) {
  return IRANIAN_MOBILE_CARRIERS.get(Number(asn)) ?? null;
}

export function buildIranianMobileNetworkDiagnostic(request, response, { setEdgeCacheControl = false } = {}) {
  if (
    !request ||
    request.method !== "GET" ||
    !request.headers?.get("Accept")?.includes("text/html")
  ) {
    return null;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }

  if (url.hostname !== "vakilahmadmousavi.ir" || url.pathname !== "/") return null;

  const cf = request.cf;
  const asn = Number(cf?.asn);
  const carrier = getIranianMobileCarrierName(asn);
  if (!carrier) return null;

  const safeMetric = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value) : null;

  const diagnostic = {
    asn,
    carrier,
    colo: safeToken(cf.colo, /^[A-Z]{3}$/),
    country: safeToken(cf.country, /^[A-Z]{2}$/),
    protocol: safeToken(cf.httpProtocol, /^HTTP\/(?:1\.1|2|3)$/),
    tlsKeyExchangeGroup: safeToken(
      cf.tlsClientKeyExchangeGroup,
      /^(?:X25519MLKEM768|X25519|P-256|P-384|P-521|UNK|NONE)$/,
    ),
    tcpRttMs: safeMetric(cf.clientTcpRtt),
    quicRttMs: safeMetric(cf.clientQuicRtt),
    deliveryRateBytesPerSecond: safeMetric(cf.edgeL4?.deliveryRate),
    responseStatus: Number.isInteger(response?.status) ? response.status : null,
    responseHasSetCookie: Boolean(response?.headers?.has?.("Set-Cookie")),
    responseVaryCookie: /(?:^|,)\s*cookie\s*(?:,|$)/i.test(response?.headers?.get?.("Vary") || ""),
    responseVaryStar: (response?.headers?.get?.("Vary") || "").trim() === "*",
    responseCacheControlPublic: /\bpublic\b/i.test(response?.headers?.get?.("Cache-Control") || ""),
    responseCacheControlNoStore: /\bno-store\b/i.test(response?.headers?.get?.("Cache-Control") || ""),
    responseCdnCacheControlPublic: /\bpublic\b/i.test(response?.headers?.get?.("Cloudflare-CDN-Cache-Control") || ""),
    edgeCachePolicy: setEdgeCacheControl ? "public" : "bypass",
  };

  return JSON.stringify(diagnostic);
}
