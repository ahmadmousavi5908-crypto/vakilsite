const NEXT_ROUTER_VARY_HEADERS = new Set([
  "rsc",
  "next-router-state-tree",
  "next-router-prefetch",
  "next-router-segment-prefetch",
]);

export function stripNextRouterVaryHeaders(headers) {
  const vary = headers.get("Vary");
  if (!vary) return headers;

  const tokens = vary.split(",").map((token) => token.trim()).filter(Boolean);
  if (tokens.includes("*")) return headers;

  const remaining = tokens.filter((token) => !NEXT_ROUTER_VARY_HEADERS.has(token.toLowerCase()));

  if (remaining.length === 0) {
    headers.delete("Vary");
  } else {
    headers.set("Vary", remaining.join(", "));
  }

  return headers;
}
