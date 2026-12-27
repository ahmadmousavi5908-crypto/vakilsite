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
  const deliveryRate = readSafeInteger(values.get("rateBytesPerSecond")) ?? readSafeInteger(values.get("rate"));

  const result = {};
  if (asn !== null) result.carrier_asn = asn;
  if (typeof colo === "string" && SAFE_COLO.test(colo)) result.edge_colo = colo;
  if (typeof protocol === "string" && ALLOWED_PROTOCOLS.has(protocol)) result.transport_protocol = protocol;
  if (rtt !== null) result.client_rtt_ms = rtt;
  if (deliveryRate !== null) result.delivery_rate_bytes_per_second = deliveryRate;

  return Object.keys(result).length ? result : null;
}
