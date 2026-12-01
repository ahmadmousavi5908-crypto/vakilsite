import { HTML_LIMITED_BOT_USER_AGENT } from "./src/lib/seo/html-limited-bots.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Keep metadata in the initial HTML for search and AI crawlers that do not execute JavaScript.
  htmlLimitedBots: HTML_LIMITED_BOT_USER_AGENT,

  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
        destination: "https://vakilahmadmousavi.ir/:path*",
        statusCode: 301,
      },
    ];
  },

  images: {
    // Keep the existing 82-quality attorney image valid under Next.js 16.
    qualities: [75, 82],
    // Reduce repeat downloads of the stable attorney portrait.
    minimumCacheTTL: 604800,
  },

  async headers() {
    const browserNoCache = {
      key: "Cache-Control",
      value: "private, max-age=0, must-revalidate",
    };
    const edgePublicCache = {
      key: "Cloudflare-CDN-Cache-Control",
      value: "public, max-age=60, stale-while-revalidate=300, stale-if-error=3600",
    };
    const privateNoStore = {
      key: "Cache-Control",
      value: "private, no-store",
    };

    return [
      {
        source: "/",
        has: [{ type: "host", value: "vakilahmadmousavi.ir" }],
        headers: [browserNoCache, edgePublicCache],
      },
      {
        source: "/articles",
        has: [{ type: "host", value: "vakilahmadmousavi.ir" }],
        headers: [browserNoCache, edgePublicCache],
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Cloudflare-CDN-Cache-Control", value: "no-store" },
        ],
      },
      { source: "/admin", headers: [privateNoStore] },
      { source: "/admin/:path*", headers: [privateNoStore] },
      { source: "/api/:path*", headers: [privateNoStore] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
