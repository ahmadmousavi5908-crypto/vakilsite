import { getSiteUrl } from "../lib/site-url.mjs";

const privatePaths = ["/admin", "/api"];

export default function robots() {
  const siteUrl = getSiteUrl();
  const hostname = siteUrl ? new URL(siteUrl).hostname : "";
  const isStagingSite = hostname === "staging.vakilahmadmousavi.ir"
    || (hostname.startsWith("vakilahmadmousavi-ir-staging.") && hostname.endsWith(".workers.dev"));
  if (isStagingSite) {
    // Let crawlers read the page-level noindex directives in the Staging layout.
    return {
      rules: [{ userAgent: "*", allow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: privatePaths,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "Claude-SearchBot",
          "PerplexityBot",
          "ChatGPT-User",
          "Claude-User",
          "Perplexity-User",
        ],
        allow: "/",
        disallow: privatePaths,
      },
      {
        // Keep model-training crawlers restricted; Google-Extended is allowed
        // so public pages can be used for Gemini grounding and other Google AI features.
        userAgent: ["GPTBot", "ClaudeBot"],
        disallow: "/",
      },
    ],
    ...(siteUrl ? { sitemap: siteUrl + "/sitemap.xml" } : {}),
  };
}
