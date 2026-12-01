import { WorkerEntrypoint } from "cloudflare:workers";
import { default as handler } from "./.open-next/worker.js";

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

// The cached entrypoint receives the host as ctx.props, which is part of its cache key.
export class OpenNextApp extends WorkerEntrypoint {
  async fetch(request) {
    if (this.ctx.props?.host !== CANONICAL_HOST) {
      return rejectUnknownHost();
    }

    return handler.fetch(request, this.env, this.ctx);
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

    const isCacheablePublicPage =
      request.method === "GET" &&
      !request.headers.has("Cookie") &&
      !request.headers.has("Authorization") &&
      (new URL(request.url).pathname === "/" ||
        new URL(request.url).pathname === "/articles");

    if (isCacheablePublicPage) {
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
