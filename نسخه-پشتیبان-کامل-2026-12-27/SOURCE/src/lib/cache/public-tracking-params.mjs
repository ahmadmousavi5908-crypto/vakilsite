const TRACKING_QUERY_PARAMS = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "ttclid",
  "twclid",
  "li_fat_id",
  "igsh",
  "igshid",
  "mibextid",
  "mc_cid",
  "mc_eid",
]);

function isTrackingParameter(name) {
  const normalized = name.toLowerCase();
  return normalized.startsWith("utm_") || TRACKING_QUERY_PARAMS.has(normalized);
}

export function stripPublicTrackingParamsForCache(request) {
  if (!request || request.method !== "GET") return request;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return request;
  }

  let changed = false;
  for (const name of [...url.searchParams.keys()]) {
    if (!isTrackingParameter(name)) continue;
    url.searchParams.delete(name);
    changed = true;
  }

  return changed ? new Request(url.toString(), request) : request;
}
