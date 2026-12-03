const CACHEABLE_PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/lawyer-cooperation",
  "/articles",
  "/legal-glossary",
  "/legal-library",
  "/legal-library/catalog",
  "/locations/khuzestan",
  "/services",
  "/services/administrative-law",
  "/services/claims-and-enforcement",
  "/services/commercial-law",
  "/services/contracts-and-obligations",
  "/services/criminal-law",
  "/services/family-law",
  "/services/inheritance-estate",
  "/services/insurance-liability",
  "/services/labor-social-security",
  "/services/legal-consultation",
  "/services/property-law",
  "/services/registration-law",
  "/services/tax-law",
]);

export function isCacheablePublicPage(request) {
  if (!request || request.method !== "GET" || !request.headers) return false;
  if (request.headers.has("Cookie") || request.headers.has("Authorization")) return false;

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return false;
  }

  return CACHEABLE_PUBLIC_PATHS.has(new URL(request.url).pathname);
}

const PUBLIC_IMAGE_QUALITIES = new Set(["75", "82"]);
const PUBLIC_IMAGE_SOURCE_PATTERN = /^\/images\/(?!.*(?:\.\.|\\|[?#]))[a-z0-9._/-]+\.(?:avif|gif|jpe?g|png|webp)$/i;

export function isCacheablePublicImage(request) {
  if (!request || request.method !== "GET" || !request.headers) return false;
  // /images assets are public and never personalized by session cookies.
  if (request.headers.has("Authorization")) return false;

  if (
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch")
  ) {
    return false;
  }

  const url = new URL(request.url);
  if (url.pathname !== "/_next/image") return false;

  const source = url.searchParams.get("url") || "";
  const width = url.searchParams.get("w") || "";
  const quality = url.searchParams.get("q") || "";

  if (!PUBLIC_IMAGE_SOURCE_PATTERN.test(source)) return false;
  if (!/^[1-9]\d{0,3}$/.test(width) || Number(width) > 3840) return false;
  if (!PUBLIC_IMAGE_QUALITIES.has(quality)) return false;

  return true;
}
