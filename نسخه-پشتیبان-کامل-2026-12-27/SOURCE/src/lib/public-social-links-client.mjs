export function createPublicSocialLinksLoader(fetcher, { cacheTtlMs = 15_000 } = {}) {
  if (typeof fetcher !== "function") {
    throw new TypeError("A fetch function is required.");
  }

  let pendingRequest = null;
  let cachedResult = null;
  let cachedAt = 0;

  return function loadPublicSocialLinks() {
    if (cachedResult && Date.now() - cachedAt < cacheTtlMs) {
      return Promise.resolve(cachedResult);
    }
    if (pendingRequest) return pendingRequest;

    const request = Promise.resolve()
      .then(() => fetcher("/api/social-links"))
      .then((response) => {
        if (!response?.ok) {
          throw new Error("Public contact settings could not be loaded.");
        }
        return Promise.all([
          response.json(),
          Promise.resolve(response.headers?.get?.("cache-control") || ""),
        ]);
      })
      .then(([data, cacheControl]) => {
        const result = {
          links: Array.isArray(data?.links) ? data.links : [],
          channels: Array.isArray(data?.channels) ? data.channels : [],
        };
        if (!/no-store/i.test(cacheControl)) {
          cachedResult = result;
          cachedAt = Date.now();
        }
        return result;
      });

    pendingRequest = request;
    const clearPendingRequest = () => {
      if (pendingRequest === request) pendingRequest = null;
    };
    request.then(clearPendingRequest, clearPendingRequest);

    return request;
  };
}

export const loadPublicSocialLinks = createPublicSocialLinksLoader((url, options) => fetch(url, options));
