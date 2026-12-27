import { HTML_LIMITED_BOT_USER_AGENT } from "./src/lib/seo/html-limited-bots.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep production source maps private to explicitly opted-in CI diagnostic builds.
  productionBrowserSourceMaps: process.env.VAKILSITE_PRIVATE_SOURCE_MAPS === "true",
  poweredByHeader: false,
  // Keep metadata in the initial HTML for search and AI crawlers that do not execute JavaScript.
  htmlLimitedBots: HTML_LIMITED_BOT_USER_AGENT,

  images: {
    // Allow the site's optimized image variants under Next.js 16.
    qualities: [75, 82],
    // Reduce repeat downloads of the stable attorney portrait.
    minimumCacheTTL: 604800,
  },

  async headers() {
    const publicPageCache = {
      key: "Cache-Control",
      value: "public, max-age=0, stale-while-revalidate=300",
    };
    const privateNoStore = {
      key: "Cache-Control",
      value: "private, no-store",
    };
    const securityHeaders = [
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
    ];

    return [
      { source: "/", headers: [publicPageCache] },
      { source: "/articles", headers: [publicPageCache] },
      { source: "/legal-navigator", headers: [publicPageCache] },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      { source: "/admin", headers: [privateNoStore] },
      { source: "/admin/:path*", headers: [privateNoStore] },
      { source: "/api/:path*", headers: [privateNoStore] },
      {
        source: "/api/social-links",
        headers: [{ key: "Cache-Control", value: "public, max-age=30, stale-while-revalidate=300" }],
      },
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  }
};

export default nextConfig;
