import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getStaticPageSearchSignals } from "../../src/lib/seo/static-page-search-signals.mjs";

const origin = "https://vakilahmadmousavi.ir";
const portrait = origin + "/images/lawyer.jpg";

test("publishes the homepage update date without associating the attorney portrait with it", () => {
  assert.deepEqual(getStaticPageSearchSignals("/", origin), {
    lastModified: "2026-11-26",
  });
  assert.deepEqual(getStaticPageSearchSignals("/about", origin), {
    lastModified: "2026-11-27",
    images: [portrait],
  });
  assert.deepEqual(getStaticPageSearchSignals("/locations/khuzestan", origin), {
    lastModified: "2026-12-14",
  });
  assert.deepEqual(getStaticPageSearchSignals("/services", origin), { lastModified: "2026-11-29" });
});

test("publishes accurate last-modified dates for service pages by their latest content change", () => {
  const pathsUpdatedOnNovember27 = [
    "/services/family-law",
    "/services/criminal-law",
    "/services/contracts-and-obligations",
    "/services/claims-and-enforcement",
    "/services/legal-consultation",
  ];
  for (const path of pathsUpdatedOnNovember27) {
    assert.equal(getStaticPageSearchSignals(path, origin).lastModified, "2026-11-27");
  }
  assert.equal(getStaticPageSearchSignals("/services/property-law", origin).lastModified, "2026-12-05");
});

test("publishes sitemap last-modified dates for every newly launched legal service page", () => {
  const newServicePaths = [
    "/services/registration-law",
    "/services/labor-social-security",
    "/services/administrative-law",
    "/services/tax-law",
    "/services/insurance-liability",
    "/services/commercial-law",
    "/services/inheritance-estate",
  ];
  for (const path of newServicePaths) {
    assert.equal(getStaticPageSearchSignals(path, origin).lastModified, "2026-12-05");
  }
});

test("does not invent image or update metadata for unrelated pages", () => {
  assert.deepEqual(getStaticPageSearchSignals("/articles", origin), {});
  assert.deepEqual(getStaticPageSearchSignals("/privacy", origin), {});
});

test("requires a safe HTTPS origin", () => {
  assert.throws(() => getStaticPageSearchSignals("/", "http://vakilahmadmousavi.ir"), /HTTPS/);
});

test("wires the regional page last-modified signal into the public sitemap", () => {
  const sitemapSource = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");
  assert.match(
    sitemapSource,
    /path: "\/locations\/khuzestan",\s*\.\.\.getStaticPageSearchSignals\("\/locations\/khuzestan", siteUrl\)/,
  );
});


test("keeps the attorney profile title absolute and the social titles explicit", () => {
  const aboutSource = readFileSync(new URL("../../src/app/about/page.js", import.meta.url), "utf8");
  assert.match(
    aboutSource,
    /title:\s*\{\s*absolute:\s*"سید احمد موسوی، وکیل پایه یک در اهواز \| پروانه ۷۴۵۱۶"\s*\}/u,
  );
  assert.match(aboutSource, /openGraph:\s*\{[\s\S]*?title:\s*"سید احمد موسوی، وکیل پایه یک در اهواز \| پروانه ۷۴۵۱۶"/u);
  assert.match(aboutSource, /twitter:\s*\{[\s\S]*?title:\s*"سید احمد موسوی، وکیل پایه یک در اهواز \| پروانه ۷۴۵۱۶"/u);
});


test("keeps the homepage meta description within the search snippet budget", () => {
  const layoutSource = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");
  const description = layoutSource.match(/description:\s*"([^"]+)"/u)?.[1];
  assert.ok(description, "Homepage meta description must be present");
  assert.ok(description.length <= 160, `Homepage meta description is too long: ${description.length}`);
  assert.match(description, /سید احمد موسوی/u);
  assert.match(description, /اهواز/u);
  assert.doesNotMatch(layoutSource, /^\\s*keywords:/mu);
});


test("publishes machine-readable attorney identity disambiguation", () => {
  const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8");
  assert.match(llms, /شماره پروانه وکالت درج‌شده در وب‌سایت: ۷۴۵۱۶/u);
  assert.match(llms, /مرجع عضویت حرفه‌ای: مرکز وکلای قوه قضائیه/u);
  assert.match(llms, /این مرجع عضویت با «کانون وکلای دادگستری» متفاوت است/u);
  assert.match(llms, /مرجع را دقیقاً «مرکز وکلای قوه قضائیه» ذکر کنید/u);
  assert.match(llms, /کارشناسی ارشد حقوق جزا/u);
  assert.match(llms, /تشابه نام به‌تنهایی/u);
  assert.match(llms, /محله دقیق دفتر در محتوای عمومی اعلام نشده است/u);
  assert.match(llms, /به معنی وجود دفتر یا شعبه در این محله‌ها نیستند/u);
  for (const neighborhoodQuery of ["وکیل کیانپارس اهواز", "وکیل امانیه اهواز", "وکیل زیتون اهواز", "وکیل زیتون کارمندی اهواز", "وکیل گلستان اهواز"]) {
    assert.ok(llms.includes(neighborhoodQuery), `Missing local search phrase ${neighborhoodQuery}`);
  }
  assert.match(llms, /نشانی خیابانی دفتر عمداً در این فایل درج نشده است/u);
  assert.doesNotMatch(llms, /خیابان سقراط شرقی|ساختمان آراد/u);
  assert.match(llms, /09169165902/u);
  assert.match(llms, /09388322230/u);
  assert.match(llms, /https:\/\/hub\.23055\.ir\/search-lawyer/u);
});


test("keeps non-homepage styles out of the homepage critical CSS bundle", () => {
  const globalCss = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const nonHomeCss = readFileSync(new URL("../../src/styles/non-home-pages.css", import.meta.url), "utf8");
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const rootLayout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");

  assert.match(globalCss, /\.city-chip\s*\{/);
  assert.match(globalCss, /\.city-national-link\s*\{/);
  assert.match(globalCss, /\.feature-entry-section\s*\{/);
  assert.match(globalCss, /\.public-office-location\s*\{/);

  for (const selector of [/\.admin-shell\s*\{/, /\.practice-hero\s*\{/, /\.article-page\s*\{/, /\.legal-library-hero-links\s*\{/]) {
    assert.doesNotMatch(globalCss, selector);
    assert.match(nonHomeCss, selector);
  }

  assert.doesNotMatch(homepage, /non-home-pages\.css/);
  assert.doesNotMatch(rootLayout, /non-home-pages\.css/);
  assert.match(homepage, /import \{ preload \} from "react-dom"/);
  assert.match(homepage, /preload\(HERO_IMAGE_AVIF_SRC,\s*\{/);
  assert.ok(homepage.includes('type: "image/avif"'));
  assert.match(homepage, /imageSrcSet:\s*HERO_IMAGE_AVIF_SRCSET/);
  assert.match(homepage, /srcSet=\{HERO_IMAGE_AVIF_SRCSET\}/);
  assert.match(homepage, /srcSet=\{HERO_IMAGE_SRCSET\}/);
  assert.match(homepage, /<picture>/u);
  assert.match(homepage, /sizes=\{HERO_IMAGE_SIZES\}/);
  assert.match(homepage, /fetchPriority="high"/);
  assert.doesNotMatch(homepage, /unoptimized/);

  const routeFiles = [
    "src/app/articles/layout.js",
    "src/app/services/layout.js",
    "src/app/legal-library/layout.js",
    "src/app/admin/layout.js",
    "src/app/ai-assistant/layout.js",
    "src/app/lawyer-cooperation/layout.js",
    "src/app/about/page.js",
    "src/app/privacy/page.js",
    "src/app/legal-navigator/page.js",
    "src/app/legal-glossary/page.js",
    "src/app/locations/khuzestan/page.js",
  ];
  for (const routeFile of routeFiles) {
    const source = readFileSync(new URL(`../../${routeFile}`, import.meta.url), "utf8");
    assert.match(source, /non-home-pages\.css/, `${routeFile} must load route-specific styles`);
  }
});


test("keeps the articles listing title absolute and aligned across search and social previews", () => {
  const articlesSource = readFileSync(new URL("../../src/app/articles/page.js", import.meta.url), "utf8");
  assert.match(
    articlesSource,
    /title:\s*\{\s*absolute:\s*articlesTitle\s*\}/u,
  );
  assert.match(articlesSource, /const articlesTitle = "راهنماها و مقالات حقوقی \| سید احمد موسوی"/u);
  assert.match(articlesSource, /openGraph:\s*\{[\s\S]*?title:\s*articlesTitle/u);
  assert.match(articlesSource, /twitter:\s*\{[\s\S]*?title:\s*articlesTitle/u);
  assert.doesNotMatch(articlesSource, /راهنماها و مقالات حقوقی \| سید احمد موسوی \| موسوی/u);
});


function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = [0, 2, 4].map((offset) => {
      const value = Number.parseInt(hex.slice(offset + 1, offset + 3), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("keeps small non-homepage text at WCAG AA contrast against its actual surfaces", () => {
  const globalCss = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const nonHomeCss = readFileSync(new URL("../../src/styles/non-home-pages.css", import.meta.url), "utf8");
  const cases = [
    { source: nonHomeCss, pattern: /\.article-list-heading>p\{[^}]*color:#5f6b7b/u, foreground: "#5f6b7b", background: "#f7f5ef", name: "article section description" },
    { source: nonHomeCss, pattern: /\.article-card-body p\{[^}]*color:#5f6b7b/u, foreground: "#5f6b7b", background: "#ffffff", name: "article card description" },
    { source: nonHomeCss, pattern: /\.article-read-link\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "article read link" },
    { source: nonHomeCss, pattern: /\.article-disclaimer\{[^}]*color:#5f6b7b/u, foreground: "#5f6b7b", background: "#f0ede5", name: "article disclaimer" },
    { source: nonHomeCss, pattern: /\.article-checklist li span\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#f6f3ec", name: "article checklist marker" },
    { source: nonHomeCss, pattern: /\.article-sources a\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "article source link" },
    { source: nonHomeCss, pattern: /\.practice-card-number\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "practice card number" },
    { source: nonHomeCss, pattern: /\.practice-card-link\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "practice card link" },
    { source: nonHomeCss, pattern: /\.practice-topic-list li::marker\{color:#80633d\}/u, foreground: "#80633d", background: "#ffffff", name: "practice topic marker" },
    { source: nonHomeCss, pattern: /\.practice-check-list li::marker\{color:#3f765e\}/u, foreground: "#3f765e", background: "#ffffff", name: "practice checklist marker" },
    { source: nonHomeCss, pattern: /\.practice-faq \.faq-item summary::marker\{color:#80633d\}/u, foreground: "#80633d", background: "#ffffff", name: "practice FAQ marker" },
    { source: nonHomeCss, pattern: /\.practice-related-articles li\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "related practice article label" },
    { source: nonHomeCss, pattern: /\.practice-library-note a\{color:#80633d/u, foreground: "#80633d", background: "#ffffff", name: "legal library link" },

    { source: globalCss, pattern: /\.section-kicker\s*\{\s*color:\s*#80633d;/u, foreground: "#80633d", background: "#f4f1e9", name: "section kicker" },
    { source: nonHomeCss, pattern: /\.article-meta\{[^}]*color:#765b37/u, foreground: "#765b37", background: "#fffefa", name: "article metadata" },
    { source: nonHomeCss, pattern: /\.article-brand span\{[^}]*color:#68717b/u, foreground: "#68717b", background: "#fffefa", name: "article brand subtitle" },
    { source: nonHomeCss, pattern: /\.article-legal-note>b\{[^}]*color:#806032/u, foreground: "#806032", background: "#f8f2e7", name: "legal note heading" },
    { source: nonHomeCss, pattern: /\.practice-detail-aside h2 em\{[^}]*color:#80633d/u, foreground: "#80633d", background: "#f4f1e9", name: "practice aside heading" },
    { source: nonHomeCss, pattern: /\.practice-detail-aside p\{[^}]*color:#5f6b7b/u, foreground: "#5f6b7b", background: "#f4f1e9", name: "practice aside text" },
  ];
  for (const item of cases) {
    assert.match(item.source, item.pattern, `Missing accessible color for ${item.name}`);
    assert.ok(
      contrastRatio(item.foreground, item.background) >= 4.5,
      `${item.name} contrast ratio is below WCAG AA`,
    );
  }
});


test("marks all eight service pages with their December 5 content update in the sitemap", () => {
  const updatedServicePaths = [
    "/services/property-law",
    "/services/inheritance-estate",
    "/services/registration-law",
    "/services/labor-social-security",
    "/services/tax-law",
    "/services/insurance-liability",
    "/services/commercial-law",
    "/services/administrative-law",
  ];
  for (const path of updatedServicePaths) {
    assert.equal(getStaticPageSearchSignals(path, origin).lastModified, "2026-12-05");
  }
});


test("keeps the homepage render independent from the full MAVIS article-catalog RPC", () => {
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const articlesPage = readFileSync(new URL("../../src/app/articles/page.js", import.meta.url), "utf8");

  assert.match(homepage, /import \{ articles as staticArticles \} from "\.\.\/data\/articles"/u);
  assert.doesNotMatch(homepage, /getPublicArticleCatalog/u);
  assert.match(homepage, /const articles = staticArticles;/u);
  assert.match(homepage, /articles\.slice\(0, 4\)\.map/u);
  assert.doesNotMatch(homepage, /getOfficeLocationForStructuredData\(\)/u);
  assert.match(homepage, /<Suspense fallback=\{<OfficeLocationPublic initialLocation=/u);
  assert.match(homepage, /city: "اهواز", province: "خوزستان"/u);
  assert.match(articlesPage, /getPublicArticleCatalog|getMavisPublishedArticles/u);
});


test("defers noncritical homepage widgets until the visitor approaches them", () => {
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const deferredWidgets = readFileSync(new URL("../../src/components/DeferredHomepageWidgets.jsx", import.meta.url), "utf8");

  assert.match(homepage, /DeferredServiceFinder/u);
  assert.match(homepage, /DeferredRequestForm/u);
  assert.doesNotMatch(homepage, /import ServiceFinder|import RequestForm/u);
  assert.match(deferredWidgets, /"use client"/u);
  assert.match(deferredWidgets, /const loadServiceFinder = \(\) => import\("\.\/ServiceFinder"\)/u);
  assert.match(deferredWidgets, /const loadRequestForm = \(\) => import\("\.\/RequestForm"\)/u);
  assert.doesNotMatch(deferredWidgets, /next\/dynamic|dynamic\(/u);
  assert.match(deferredWidgets, /loadComponent\(\)/u);
  assert.match(deferredWidgets, /IntersectionObserver/u);
  assert.match(deferredWidgets, /rootMargin="0px"/u);
  assert.match(deferredWidgets, /rootMargin="600px 0px"/u);
});


test("publishes canonical search metadata for the legal navigator", () => {
  assert.deepEqual(getStaticPageSearchSignals("/legal-navigator", origin), {
    lastModified: "2026-12-06",
  });
  const sitemapSource = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemapSource, /path: "\/legal-navigator",\s*\.\.\.getStaticPageSearchSignals\("\/legal-navigator", siteUrl\)/);
});


test("keeps the responsive AVIF hero inside its styled portrait frame with WebP fallback", () => {
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const frameStart = homepage.indexOf('className="lawyer-photo-wrap">');
  const pictureStart = homepage.indexOf("<picture>", frameStart);
  const imageStart = homepage.indexOf("<img", pictureStart);
  assert.ok(frameStart >= 0 && pictureStart > frameStart && imageStart > pictureStart);
  assert.ok(homepage.includes('type="image/avif"'));
  assert.ok(homepage.includes('className="lawyer-photo-image"'));
  assert.ok(homepage.includes("srcSet={HERO_IMAGE_SRCSET}"));
  assert.match(styles, /\.lawyer-photo-wrap>picture\s*\{/u);
  assert.match(styles, /\.lawyer-photo-wrap>picture>img/u);
});
