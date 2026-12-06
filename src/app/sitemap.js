import { articles } from "../data/articles";
import { getMavisPublishedArticlesForSitemap } from "../lib/mavis/published-editorial";
import { practiceAreas } from "../data/practice-areas";
import { getIndexableLegalRecords } from "../lib/legal-library";
import { getSiteUrl } from "../lib/site-url.mjs";
import { buildSitemapEntries } from "../lib/sitemap.mjs";
import { getStaticPageSearchSignals } from "../lib/seo/static-page-search-signals.mjs";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const siteUrl = getSiteUrl(process.env, { required: true });
  const publishedArticles = await getMavisPublishedArticlesForSitemap();
  const publishedSlugs = new Set(publishedArticles.map((article) => article.slug));
  const latestPublishedAt = publishedArticles.reduce((latest, article) => {
    const value = article.publishedAt;
    const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
    if (!Number.isFinite(timestamp)) return latest;
    return !latest || timestamp > Date.parse(latest) ? value : latest;
  }, null);
  const entries = [
    { path: "/", ...getStaticPageSearchSignals("/", siteUrl), changeFrequency: "weekly", priority: 1 },
    { path: "/ai-assistant", changeFrequency: "monthly", priority: 0.6 },
    { path: "/legal-navigator", ...getStaticPageSearchSignals("/legal-navigator", siteUrl), changeFrequency: "monthly", priority: 0.9 },
    { path: "/business-legal-readiness", ...getStaticPageSearchSignals("/business-legal-readiness", siteUrl), changeFrequency: "monthly", priority: 0.85 },
    { path: "/lawyer-cooperation", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    {
      path: "/articles",
      changeFrequency: "weekly",
      priority: 0.8,
      ...(latestPublishedAt ? { lastModified: latestPublishedAt } : {}),
    },
    {
      path: "/articles/library",
      changeFrequency: "weekly",
      priority: 0.75,
      ...(latestPublishedAt ? { lastModified: latestPublishedAt } : {}),
    },
    { path: "/services", ...getStaticPageSearchSignals("/services", siteUrl), changeFrequency: "monthly", priority: 0.9 },
    { path: "/about", ...getStaticPageSearchSignals("/about", siteUrl), changeFrequency: "monthly", priority: 0.8 },
    { path: "/locations/khuzestan", ...getStaticPageSearchSignals("/locations/khuzestan", siteUrl), changeFrequency: "monthly", priority: 0.8 },
    ...practiceAreas.map((area) => ({
      path: "/services/" + area.slug,
      ...getStaticPageSearchSignals("/services/" + area.slug, siteUrl),
      changeFrequency: "monthly",
      priority: 0.8,
    })),
    { path: "/legal-glossary", changeFrequency: "monthly", priority: 0.8 },
    { path: "/legal-library", changeFrequency: "monthly", priority: 0.7 },
    { path: "/legal-library/catalog", changeFrequency: "monthly", priority: 0.7 },
    ...getIndexableLegalRecords().map((record) => ({
      path: record.path,
      changeFrequency: "monthly",
      priority: 0.55,
    })),
    ...articles.filter((article) => !publishedSlugs.has(article.slug)).map((article) => ({
      path: "/articles/" + article.slug,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
    ...publishedArticles.filter((article) => article.isIndexable === true).map((article) => ({
      path: "/articles/" + article.slug,
      changeFrequency: "monthly",
      priority: 0.7,
      ...(article.publishedAt ? { lastModified: article.publishedAt } : {}),
      ...(article.coverImageUseForSeo && article.coverImageUrl
        ? { images: [article.coverImageUrl] }
        : {}),
    })),
  ];

  return buildSitemapEntries(entries, siteUrl);
}
