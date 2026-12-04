import { WorkerEntrypoint } from "cloudflare:workers";
import { default as handler } from "./.open-next/worker.js";
import { isCacheablePublicImage, isCacheablePublicPage } from "./src/lib/cache/public-route-policy.mjs";

const CANONICAL_HOST = "vakilahmadmousavi.ir";
const WWW_HOST = "www.vakilahmadmousavi.ir";

function privateNoStoreHeaders(extra = {}) {
  return {
    ...extra,
    "Cache-Control": "private, no-store",
    "Cloudflare-CDN-Cache-Control": "no-store",
  };
}

function redirectToCanonical(request) {
  const target = new URL(request.url);
  target.protocol = "https:";
  target.hostname = CANONICAL_HOST;
  target.port = "";

  return new Response(null, {
    status: 301,
    headers: privateNoStoreHeaders({ Location: target.toString() }),
  });
}

function rejectUnknownHost() {
  return new Response("Misdirected Request", {
    status: 421,
    headers: privateNoStoreHeaders({ "Content-Type": "text/plain; charset=utf-8" }),
  });
}

function withPublicImageCacheHeaders(response) {
  if (!response.ok) return response;
  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().startsWith("image/")) return response;

  const headers = new Headers(response.headers);
  const varyValues = new Set(
    (headers.get("Vary") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
  if (varyValues.has("*")) return response;
  varyValues.add("Accept");
  headers.set("Vary", [...varyValues].join(", "));
  headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400",
  );
  headers.set(
    "Cloudflare-CDN-Cache-Control",
    "public, max-age=604800, stale-while-revalidate=86400",
  );

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// The cached entrypoint receives the host as ctx.props, which is part of its cache key.
export class OpenNextApp extends WorkerEntrypoint {
  async fetch(request) {
    if (this.ctx.props?.host !== CANONICAL_HOST) {
      return rejectUnknownHost();
    }

    const response = await handler.fetch(request, this.env, this.ctx);
    return isCacheablePublicImage(request)
      ? withPublicImageCacheHeaders(response)
      : response;
  }
}

// This gateway is intentionally uncached. It canonicalizes www before the
// cached OpenNext entrypoint is invoked, preventing cross-host cache reuse.
export default {
  async fetch(request, _env, ctx) {
    const hostname = new URL(request.url).hostname.toLowerCase();

    if (hostname === WWW_HOST) {
      return redirectToCanonical(request);
    }
    if (hostname !== CANONICAL_HOST) {
      return rejectUnknownHost();
    }

    const app = ctx.exports.OpenNextApp({ props: { host: hostname } });
    const isRscRequest =
      request.headers.get("RSC") === "1" ||
      request.headers.has("Next-Router-Prefetch") ||
      request.headers.has("Next-Router-Segment-Prefetch");

    if (isRscRequest) {
      const response = await app.fetch(request, { cache: "no-store" });
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.set("Cloudflare-CDN-Cache-Control", "no-store");

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }


    if (isCacheablePublicImage(request)) {
      // The optimizer only reads public local images. Workers Cache honors the
      // image response's Vary: Accept header to keep format variants isolated.
      return app.fetch(request, {
        cf: {
          cacheControl: "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400",
        },
      });
    }

    if (isCacheablePublicPage(request)) {
      // The gateway chooses a short edge TTL for these explicitly public HTML routes.
      // cf.cacheControl is the documented per-call cache policy for ctx.exports.
      return app.fetch(request, {
        cf: {
          cacheControl: "public, max-age=60, stale-while-revalidate=300",
        },
      });
    }

    // Everything else bypasses the inner entrypoint cache by default.
    return app.fetch(request, { cache: "no-store" });
  },
};
