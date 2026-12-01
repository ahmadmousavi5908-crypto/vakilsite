import { HTML_LIMITED_BOT_USER_AGENT } from "./src/lib/seo/html-limited-bots.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Keep metadata in the initial HTML for search and AI crawlers that do not execute JavaScript.
  htmlLimitedBots: HTML_LIMITED_BOT_USER_AGENT,

  images: {
    // Keep the existing 82-quality attorney image valid under Next.js 16.
    qualities: [75, 82],
    // Reduce repeat downloads of the stable attorney portrait.
    minimumCacheTTL: 604800,
  },

  async headers() {
    const publicPageCache = {
      key: "Cache-Control",
      value: "public, max-age=0, must-revalidate",
    };
    const edgePublicCache = {
      key: "Cloudflare-CDN-Cache-Control",
      value: "public, max-age=60, stale-while-revalidate=300, stale-if-error=3600",
    };
    const privateNoStore = {
      key: "Cache-Control",
      value: "private, no-store",
    };
    const edgeNoStore = {
      key: "Cloudflare-CDN-Cache-Control",
      value: "no-store",
    };
    const hostSafeVary = {
      key: "Vary",
      value: "Host, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept-Encoding",
    };

    return [
      { source: "/", headers: [publicPageCache, edgePublicCache, hostSafeVary] },
      { source: "/articles", headers: [publicPageCache, edgePublicCache, hostSafeVary] },
      {
        source: "/",
        has: [{ type: "header", key: "RSC", value: "1" }],
        headers: [privateNoStore, edgeNoStore],
      },
      {
        source: "/articles",
        has: [{ type: "header", key: "RSC", value: "1" }],
        headers: [privateNoStore, edgeNoStore],
      },
      {
        source: "/:path*",
        has: [{ type: "header", key: "RSC", value: "1" }],
        headers: [privateNoStore, edgeNoStore],
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
        headers: [privateNoStore, edgeNoStore],
      },
      {
        source: "/:path*",
        has: [{ type: "header", key: "RSC", value: "1" }],
        headers: [privateNoStore, edgeNoStore],
      },
      { source: "/admin", headers: [privateNoStore, edgeNoStore] },
      { source: "/admin/:path*", headers: [privateNoStore, edgeNoStore] },
      { source: "/api/:path*", headers: [privateNoStore, edgeNoStore] },
      {
        source: "/:path*",
        headers: [
          hostSafeVary,
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  }
};

export default nextConfig;
