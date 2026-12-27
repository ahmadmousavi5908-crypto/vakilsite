export function withPublicImageCacheHeaders(response) {
  if (!response?.ok || response.headers.has("Set-Cookie")) return response;
  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().startsWith("image/")) return response;

  const headers = new Headers(response.headers);
  const varyValues = (headers.get("Vary") || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (varyValues.some((value) => value === "*")) return response;
  if (!varyValues.some((value) => value.toLowerCase() === "accept")) varyValues.push("Accept");

  headers.set("Vary", varyValues.join(", "));
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400");
  headers.set("Cloudflare-CDN-Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
