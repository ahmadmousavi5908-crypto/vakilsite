import Link from "next/link";
import { notFound } from "next/navigation";
import { practiceAreas } from "../../../data/practice-areas";
import { getPracticeAreaMetaTitle, getPracticeAreaSearchTitle } from "../../../lib/seo/practice-area-search-titles.mjs";
import { getRelatedArticlesForPracticeArea } from "../../../lib/seo/article-related-practice-area.mjs";
import JsonLd from "../../../components/JsonLd";
import { getSiteUrl } from "../../../lib/site-url.mjs";
import { buildBreadcrumbSchema } from "../../../lib/seo/breadcrumb-schema.mjs";
import { buildFaqPageSchema, buildPracticeAreaServiceSchema, buildSchemaGraph } from "../../../lib/seo/structured-content-schema.mjs";
import { getStaticPageSearchSignals } from "../../../lib/seo/static-page-search-signals.mjs";

const RELATED_PRACTICE_AREA_SLUGS = Object.freeze({
  "family-law": ["inheritance-estate", "legal-consultation", "claims-and-enforcement"],
  "criminal-law": ["claims-and-enforcement", "administrative-law", "legal-consultation"],
  "property-law": ["registration-law", "contracts-and-obligations", "claims-and-enforcement"],
  "registration-law": ["property-law", "administrative-law", "inheritance-estate"],
  "contracts-and-obligations": ["commercial-law", "property-law", "claims-and-enforcement"],
  "claims-and-enforcement": ["commercial-law", "labor-social-security", "tax-law"],
  "legal-consultation": ["administrative-law", "labor-social-security", "tax-law", "insurance-liability"],
  "labor-social-security": ["administrative-law", "tax-law", "insurance-liability"],
  "administrative-law": ["tax-law", "registration-law", "labor-social-security"],
  "tax-law": ["administrative-law", "commercial-law", "labor-social-security"],
  "insurance-liability": ["labor-social-security", "criminal-law", "claims-and-enforcement"],
  "commercial-law": ["contracts-and-obligations", "tax-law", "claims-and-enforcement"],
  "inheritance-estate": ["family-law", "property-law", "registration-law"],
});

export function generateStaticParams() {
  return practiceAreas.map((area) => ({ slug: area.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const area = practiceAreas.find((item) => item.slug === slug);
  if (!area) return { title: "حوزه خدمات پیدا نشد" };
  const searchTitle = getPracticeAreaSearchTitle(slug, area.title);
  const metaTitle = getPracticeAreaMetaTitle(slug, searchTitle);
  const fullTitle = `${metaTitle} | سید احمد موسوی`;
  return {
    title: { absolute: fullTitle },
    description: area.description,
    alternates: { canonical: "/services/" + area.slug },
    openGraph: { type: "website", locale: "fa_IR", title: fullTitle, description: area.description, images: [{ url: "/images/lawyer.jpg", alt: "تصویر سید احمد موسوی، وکیل پایه یک دادگستری در اهواز" }] },
    twitter: { card: "summary_large_image", title: fullTitle, description: area.description, images: ["/images/lawyer.jpg"] },
  };
}

export default async function PracticeAreaPage({ params }) {
  const { slug } = await params;
  const area = practiceAreas.find((item) => item.slug === slug);
  if (!area) notFound();

  const siteUrl = getSiteUrl();
  const serviceSchema = buildPracticeAreaServiceSchema(siteUrl, area);
  const pageUrl = siteUrl ? new URL("/services/" + area.slug, siteUrl).href : null;
  const faqSchema = pageUrl ? buildFaqPageSchema(pageUrl, area.faqs) : null;
  const pageLastModified = area.lastReviewed || (siteUrl ? getStaticPageSearchSignals("/services/" + area.slug, siteUrl).lastModified : null);
  const pageSchema = pageUrl && pageLastModified
    ? {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": pageUrl + "#webpage",
        url: pageUrl,
        name: getPracticeAreaSearchTitle(slug, area.title),
        inLanguage: "fa-IR",
        dateModified: pageLastModified,
        author: { "@id": siteUrl + "/#attorney" },
        ...(serviceSchema?.["@id"] ? { mainEntity: { "@id": serviceSchema["@id"] } } : {}),
      }
    : null;
  const relatedArticles = getRelatedArticlesForPracticeArea(slug);
  const relatedPracticeAreas = (RELATED_PRACTICE_AREA_SLUGS[slug] || [])
    .map((relatedSlug) => practiceAreas.find((item) => item.slug === relatedSlug))
    .filter(Boolean);
  const structuredBreadcrumb = siteUrl
    ? buildBreadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", path: "/" },
        { name: "حوزه‌های خدمات حقوقی", path: "/services" },
        { name: area.title },
      ])
    : null;
  const structuredData = buildSchemaGraph(structuredBreadcrumb, serviceSchema, faqSchema, pageSchema);
  const requestHref = `/?service=${encodeURIComponent(area.title)}&from=${encodeURIComponent(`/services/${area.slug}`)}#contact`;

  return (
    <main className="practice-page" dir="rtl">
      {structuredData && <JsonLd data={structuredData} />}
      <header className="article-header"><div className="container article-header-inner">
        <Link href="/" className="article-brand">خدمات حقوقی <span>سید احمد موسوی · اهواز و سراسر ایران</span></Link>
        <Link href={requestHref} className="article-header-cta">ثبت درخواست اولیه ←</Link>
      </div></header>
      <section className="practice-hero"><div className="container">
        <div className="article-breadcrumb"><Link href="/">صفحه اصلی</Link><span>←</span><Link href="/services">حوزه‌های خدمات</Link><span>←</span><span>{area.title}</span></div>
        <span className="section-kicker">LEGAL SERVICES · IRANIAN LAW</span>
        <h1>{getPracticeAreaSearchTitle(slug, area.title)}<br/><em>بررسی موردی و مستند</em></h1>
        <p>{area.description}</p>
      </div></section>
      <section className="container practice-detail-layout">
        <article className="practice-detail-main">
          {area.contentAuthor && area.lastReviewed ? (
            <div className="article-meta practice-content-meta">
              <span>مسئول محتوای حقوقی: {area.contentAuthor}، {area.contentAuthorRole}</span>
              <time dateTime={area.lastReviewed}>آخرین بازبینی: {area.lastReviewedLabel || area.lastReviewed}</time>
            </div>
          ) : null}
          <h2>{area.sectionHeadings?.intro || "درباره این حوزه"}</h2><p>{area.intro}{slug === "criminal-law" ? " پشتوانه تحصیلی کارشناسی ارشد حقوق جزا و جرم‌شناسی نیز در کنار بررسی مستند ادله، عنوان اتهام و مرحله رسیدگی، مبنای تحلیل حقوقی این حوزه است؛ با این حال خدمات و بررسی پرونده‌ها به حوزه کیفری محدود نیست." : ""}</p>
          {area.localCoverage ? (
            <section className="practice-search-intent" aria-labelledby="practice-local-coverage-title">
              <h2 id="practice-local-coverage-title">پوشش خدمات در اهواز و خوزستان</h2>
              <p>{area.localCoverage} <Link href="/locations/khuzestan">اطلاعات مناطق تحت پوشش اهواز و خوزستان</Link>.</p>
            </section>
          ) : null}
          {area.searchIntentGuidance ? (
            <section className="practice-search-intent" aria-labelledby="practice-search-intent-title">
              <h2 id="practice-search-intent-title">پیش از انتخاب وکیل چه معیارهایی را بررسی کنید؟</h2>
              <p>{area.searchIntentGuidance}</p>
            </section>
          ) : null}
          <h2>{area.sectionHeadings?.topics || "موضوعات قابل بررسی"}</h2>
          <ul className="practice-topic-list">{area.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
          <h2>{area.sectionHeadings?.checks || "برای بررسی اولیه چه مدارکی آماده کنید؟"}</h2>
          <ul className="practice-check-list">{area.checks.map((item) => <li key={item}>{item}</li>)}</ul>
          {Array.isArray(area.reviewSteps) && area.reviewSteps.length > 0 && (
            <section className="practice-review-steps" aria-labelledby="practice-review-steps-title">
              <h2 id="practice-review-steps-title">{area.sectionHeadings?.review || "پرونده چگونه بررسی می‌شود؟"}</h2>
              <ul className="practice-check-list">
                {area.reviewSteps.map((step) => <li key={step}>{step}</li>)}
              </ul>
            </section>
          )}
          {Array.isArray(area.legalGuides) && area.legalGuides.length > 0 && (
            <section className="practice-review-steps practice-legal-guides" aria-labelledby="practice-legal-guides-title">
              <h2 id="practice-legal-guides-title">{area.sectionHeadings?.guides || "تفاوت مسیرهای قانونی در این حوزه"}</h2>
              <ul className="practice-check-list">
                {area.legalGuides.map((guide) => (
                  <li key={guide.title}>
                    <p><b>{guide.title}</b></p>
                    <p>{guide.summary}</p>
                    <p><b>مدارک تعیین‌کننده:</b> {guide.evidence.join("، ")}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {area.registrationNotice && (
            <div className="article-legal-note">
              <b>{area.registrationNotice.title}</b>
              <p>{area.registrationNotice.body}</p>
            </div>
          )}
          <div className="article-legal-note"><b>توضیح مهم</b><p>{area.note}</p></div>
          {Array.isArray(area.faqs) && area.faqs.length > 0 && (
            <section className="practice-faq" aria-labelledby="practice-faq-title">
              <h2 id="practice-faq-title">پرسش‌های رایج درباره {area.shortTitle}</h2>
              <div className="faq-list">
                {area.faqs.map((faq) => (
                  <details className="faq-item" key={faq.question}>
                    <summary>{faq.question}</summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          {Array.isArray(area.legalSources) && area.legalSources.length > 0 && (
            <section className="practice-related-articles" aria-labelledby="practice-legal-sources-title">
              <h2 id="practice-legal-sources-title">منابع قانونی و مقررات قابل مراجعه</h2>
              <ul>
                {area.legalSources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>
                    <p>{source.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {relatedArticles.length > 0 && (
            <section className="practice-related-articles" aria-labelledby="practice-related-articles-title">
              <h2 id="practice-related-articles-title">راهنماهای مرتبط با {area.shortTitle}</h2>
              <ul>
                {relatedArticles.map((article) => (
                  <li key={article.slug}>
                    <Link href={article.href}>{article.title}</Link>
                    <p>{article.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {relatedPracticeAreas.length > 0 && (
            <section className="practice-related-articles" aria-labelledby="practice-related-areas-title">
              <h2 id="practice-related-areas-title">حوزه‌های حقوقی مرتبط با {area.shortTitle}</h2>
              <ul>
                {relatedPracticeAreas.map((relatedArea) => (
                  <li key={relatedArea.slug}>
                    <Link href={"/services/" + relatedArea.slug}>{relatedArea.title}</Link>
                    <p>{relatedArea.description}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
        <aside className="practice-detail-aside">
          <span className="section-kicker">CASE REVIEW</span>
          <h2>پرونده شما<br/><em>شرایط خاص خودش را دارد.</em></h2>
          <p>شرح اولیه موضوع، شهر محل رسیدگی و مرحله فعلی را ثبت کنید. اطلاعات محرمانه و مدارک هویتی را در فرم عمومی ننویسید.</p>
          <Link href={requestHref}>ثبت درخواست بررسی اولیه ←</Link>
          <Link href="/services">مشاهده همه حوزه‌ها</Link>
        </aside>
      </section>
      <footer className="article-footer"><div className="container"><Link href="/">بازگشت به صفحه اصلی</Link><span>اطلاع‌رسانی حقوقی بر پایه قوانین ایران</span></div></footer>
    </main>
  );
}
