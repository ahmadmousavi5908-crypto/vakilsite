const safeInteger = (value) => Number.isFinite(value) && value >= 0
  ? String(Math.round(value))
  : null;

const safeToken = (value, pattern, fallback = null) =>
  typeof value === "string" && pattern.test(value) ? value : fallback;

export function buildCloudflareNetworkTiming(cf) {
  if (!cf || typeof cf !== "object") return null;

  const fields = [
    ["asn", safeInteger(cf.asn)],
    ["proto", safeToken(cf.httpProtocol, /^HTTP\\/(?:1\\.1|2|3)$/)],
    ["org", typeof cf.asOrganization === "string" && cf.asOrganization.length && !/[\r\n]/.test(cf.asOrganization)
      ? encodeURIComponent(cf.asOrganization.slice(0, 96))
      : null],
    ["colo", safeToken(cf.colo, /^[A-Z]{3}$/)],
    ["country", safeToken(cf.country, /^[A-Z]{2}$/)],
    ["tcp", safeInteger(cf.clientTcpRtt)],
    ["quic", safeInteger(cf.clientQuicRtt)],
    ["rate", safeInteger(cf.edgeL4?.deliveryRate)],
  ].filter(([, value]) => value !== null);

  if (fields.length === 0) return null;

  return `cfnet;desc="${fields.map(([key, value]) => `${key}=${value}`).join("|")}"`;
}
