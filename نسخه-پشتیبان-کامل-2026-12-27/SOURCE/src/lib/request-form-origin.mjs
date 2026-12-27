export function getRequestOriginPage(search, pathname = "/") {
  const params = new URLSearchParams(typeof search === "string" ? search : "");
  const requestedFrom = params.get("from");
  if (typeof requestedFrom === "string" && /^\/services\/[a-z0-9-]{1,100}$/.test(requestedFrom)) {
    return requestedFrom;
  }
  return typeof pathname === "string" && pathname.startsWith("/") ? pathname : "/";
}
