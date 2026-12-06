import Link from "next/link";
import JsonLd from "../../components/JsonLd";
import BusinessLegalReadiness from "../../components/BusinessLegalReadiness";
import { getSiteUrl } from "../../lib/site-url.mjs";
import { buildBreadcrumbSchema } from "../../lib/seo/breadcrumb-schema.mjs";
import "../../styles/non-home-pages.css";
import "../../styles/business-legal-readiness.css";

export const metadata = {
  title: "چک‌لیست آمادگی حقوقی کسب‌وکار | موسوی",
  description: "چک‌لیست تعاملی و رایگان برای مرور قراردادها، مطالبات، نیروی انسانی، مالیات، اسناد ثبتی و املاک کسب‌وکار؛ همراه با مسیرهای عمومی پیگیری حقوقی.",
  keywords: [
    "چک لیست حقوقی کسب و کار",
    "مشاوره حقوقی کسب و کار اهواز",
    "وکیل قراردادهای تجاری اهواز",
    "وکیل اختلافات شرکت اهواز",
    "وکیل مطالبات تجاری اهواز",
    "مشاوره حقوقی کارفرمایان اهواز",
    "چک لیست قرارداد و مطالبات",
  ],
  alternates: { canonical: "/business-legal-readiness" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/business-legal-readiness",
    title: "چک‌لیست آمادگی حقوقی کسب‌وکار | موسوی",
    description: "مرور عمومی قراردادها، مطالبات، کارکنان، مالیات و اسناد کسب‌وکار در یک چک‌لیست قابل چاپ.",
    siteName: "وکیل سید احمد موسوی",
  },
};

export default function BusinessLegalReadinessPage() {
  const siteUrl = getSiteUrl();
  const breadcrumb = siteUrl
    ? buildBreadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", path: "/" },
        { name: "خدمات حقوقی", path: "/services" },
        { name: "چک‌لیست آمادگی حقوقی کسب‌وکار" },
      ])
    : null;

  return (
    <>
      {breadcrumb && <JsonLd data={breadcrumb} />}
      <BusinessLegalReadiness />
    </>
  );
}
