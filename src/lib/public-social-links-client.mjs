export function createPublicSocialLinksLoader(fetcher) {
  if (typeof fetcher !== "function") {
    throw new TypeError("A fetch function is required.");
  }

  let pendingRequest = null;

  return function loadPublicSocialLinks() {
    if (pendingRequest) return pendingRequest;

    const request = Promise.resolve()
      .then(() => fetcher("/api/social-links", { cache: "no-store", credentials: "omit" }))
      .then((response) => {
        if (!response?.ok) {
          throw new Error("Public contact settings could not be loaded.");
        }
        return response.json();
      })
      .then((data) => ({
        links: Array.isArray(data?.links) ? data.links : [],
        channels: Array.isArray(data?.channels) ? data.channels : [],
      }));

    pendingRequest = request;
    const clearPendingRequest = () => {
      if (pendingRequest === request) pendingRequest = null;
    };
    request.then(clearPendingRequest, clearPendingRequest);

    return request;
  };
}

export const loadPublicSocialLinks = createPublicSocialLinksLoader((url, options) => fetch(url, options));
