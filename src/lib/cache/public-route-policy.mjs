const CACHEABLE_PUBLIC_PATHS = new Set([
  "/",
  "/about",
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
