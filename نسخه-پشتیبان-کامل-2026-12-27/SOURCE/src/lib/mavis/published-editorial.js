import { cache } from "react";
import { articles as siteArticles } from "../../data/articles";
import { createPublicClient } from "../supabase/public";
import { getInMemoryCachedValue } from "../cache/in-memory-cache.mjs";
import { mapPublishedEditorialRecord } from "./editorial-content-core.mjs";

async function loadPublishedArticles() {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_mavis_published_articles");
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new TypeError("Published article RPC returned an invalid payload.");
  }

  return data
    .map((record) => mapPublishedEditorialRecord({
      ...record,
      updated_at: record.published_at,
      status: "published",
    }))
    .filter(Boolean);
}

async function loadCachedPublishedArticles() {
  return getInMemoryCachedValue(
    "public:mavis-published-articles:v1",
    loadPublishedArticles,
    { ttlMs: 60_000, staleIfErrorMs: 300_000 },
  );
}


export const getMavisPublishedArticlesForSitemap = cache(async function getMavisPublishedArticlesForSitemap() {
  try {
    return await loadCachedPublishedArticles();
  } catch (error) {
    console.error(
      "[mavis] Sitemap could not load CMS published articles; static URLs remain available:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return [];
  }
});

export const getMavisPublishedArticles = cache(async function getMavisPublishedArticles() {
  try {
    return await loadCachedPublishedArticles();
  } catch (error) {
    console.error(
      "[mavis] Unable to load public published articles:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return [];
  }
});

export async function getPublicArticleBySlug(slug) {
  const published = await getMavisPublishedArticles();
  const cmsArticle = published.find((article) => article.slug === slug);
  if (cmsArticle) return cmsArticle;
  return siteArticles.find((article) => article.slug === slug) || null;
}

export async function getPublicArticleCatalog() {
  const published = await getMavisPublishedArticles();
  const publishedSlugs = new Set(published.map((article) => article.slug));
  const legacy = siteArticles.filter((article) => !publishedSlugs.has(article.slug));
  return [...published, ...legacy];
}
