import Link from "next/link";
import { DeferredRequestForm } from "../../components/DeferredHomepageWidgets";
import CallbackIntakeForm from "../../components/CallbackIntakeForm";
import { practiceAreas } from "../../data/practice-areas";
import { getSiteUrl } from "../../lib/site-url.mjs";

const siteUrl = getSiteUrl();
const featuredSlugs = [
  "criminal-law",
  "property-law",
  "family-law",
  "inheritance-estate",
  "contracts-and-obligations",
  "claims-and-enforcement",
];
const featuredAreas = featuredSlugs
  .map((slug) => practiceAreas.find((area) => area.slug === slug))
  .filter(Boolean);
const requestServices = practiceAreas.map((area, index) => ({
  n: String(index + 1),
  title: area.title,
}));

export const metadata = {
  title: "درخواست بررسی اولیه پرونده",
  description: "موضوع حقوقی خود را انتخاب کنید و درخواست بررسی اولیه را ثبت کنید. دفتر فعالیت در اهواز است و درخواست از سراسر ایران قابل ثبت است.",
  alternates: { canonical: "/consultation" },
  robots: {
    index: false,
    follow: true,
    googleBot: { index: false, follow: true },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    ...(siteUrl ? { url: new URL("/consultation", siteUrl).href } : {}),
    title: "درخواست بررسی اولیه پرونده | وکیل سید احمد موسوی",
    description: "انتخاب حوزه پرونده، شرح کوتاه مسئله و ثبت درخواست برای بررسی اولیه؛ دفتر در اهواز و امکان ثبت درخواست از سراسر ایران.",
    images: [{ url: "/images/lawyer.jpg", alt: "سید احمد موسوی، وکیل دادگستری در اهواز" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "درخواست بررسی اولیه پرونده | وکیل سید احمد موسوی",
    description: "موضوع حقوقی خود را انتخاب کنید و درخواست بررسی اولیه را ثبت کنید.",
    images: ["/images/lawyer.jpg"],
  },
};

export default function ConsultationLandingPage() {
  return (
    <main className="practice-page consultation-landing" dir="rtl">
      <header className="article-header">
        <div className="container article-header-inner">
          <Link href="/" className="article-brand">
            وکیل سید احمد موسوی <span>اهواز، خوزستان · ثبت درخواست از سراسر ایران</span>
          </Link>
          <Link href="#callback" className="article-header-cta">درخواست تماس تلفنی ←</Link>
        </div>
      </header>

      <section className="practice-hero consultation-landing-hero">
        <div className="container">
          <span className="section-kicker">INITIAL CASE REVIEW</span>
          <h1>برای شروع، موضوع پرونده‌تان را مشخص کنید.</h1>
          <p>
            حوزه نزدیک به مسئله خود را انتخاب کنید، درخواست تماس تلفنی ثبت کنید یا از فرم پیام‌رسان استفاده کنید.
            پس از دریافت شرح کوتاه، امکان ارائه خدمت و قدم بعدی با توجه به وضعیت پرونده بررسی می‌شود.
          </p>
          <div className="hero-actions">
            <Link href="#contact" className="btn btn-gold">شروع ثبت درخواست <span>←</span></Link>
            <Link href="/services" className="text-link">مشاهده همه حوزه‌های فعالیت <span>←</span></Link>
          </div>
          <p className="consultation-location-note">
            دفتر فعالیت در اهواز مستقر است؛ درخواست اولیه از شهرهای خوزستان و سایر نقاط ایران قابل ثبت است.
          </p>
        </div>
      </section>

      <section className="section consultation-callback-section" id="callback">
        <div className="container">
          <div className="center-heading">
            <span className="section-kicker">CALLBACK REQUEST</span>
            <h2>درخواست تماس <em>از دفتر</em></h2>
            <p>نام، شماره تماس، شهر و حوزه حقوقی را وارد کنید. برای ثبت درخواست، شرح پرونده یا مدارک لازم نیست.</p>
          </div>
          <CallbackIntakeForm areas={practiceAreas} />
        </div>
      </section>

      <section className="section consultation-form-section" id="contact">
        <div className="container">
          <div className="center-heading">
            <span className="section-kicker">REQUEST REVIEW</span>
            <h2>درخواست بررسی <em>اولیه پرونده</em></h2>
            <p>موضوع، شهر و شرح کوتاه مسئله را وارد کنید تا متن درخواست برای ارسال آماده شود.</p>
          </div>
          <DeferredRequestForm services={requestServices} />
        </div>
      </section>

      <section className="section consultation-areas-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-kicker">CHOOSE A PRACTICE AREA</span>
              <h2>موضوع درخواست شما <em>کدام حوزه است؟</em></h2>
            </div>
            <p>برای آشنایی با مسیرهای هر موضوع، صفحه اختصاصی آن را ببینید. فهرست کامل حوزه‌ها نیز در فرم درخواست در دسترس است.</p>
          </div>

          <div className="service-grid consultation-service-grid">
            {featuredAreas.map((area, index) => (
              <article className="service-card" key={area.slug}>
                <div className="service-card-top">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span className="service-arrow" aria-hidden="true">↙</span>
                </div>
                <h3>{area.title}</h3>
                <p>{area.description}</p>
                <Link className="card-more" href={"/services/" + area.slug}>
                  جزئیات این حوزه <b>←</b>
                </Link>
              </article>
            ))}
          </div>

          <div className="services-all-link">
            <Link href="/services">مشاهده همه ۱۳ حوزه حقوقی و تخصصی <span aria-hidden="true">←</span></Link>
          </div>
        </div>
      </section>

      <section className="section process-section consultation-process-section">
        <div className="container">
          <div className="center-heading">
            <span className="section-kicker">HOW TO START</span>
            <h2>ثبت درخواست، <em>در سه گام ساده</em></h2>
            <p>برای شروع، عنوان حقوقی دقیق لازم نیست؛ شرح روشن مسئله و مرحله پرونده کافی است.</p>
          </div>
          <div className="process-grid">
            <div className="process-step">
              <span className="step-no">۱</span><div className="step-line" />
              <h3>موضوع را انتخاب کنید</h3>
              <p>حوزه پرونده و شهر محل رسیدگی را مشخص کنید.</p>
            </div>
            <div className="process-step">
              <span className="step-no">۲</span><div className="step-line" />
              <h3>شرح کوتاهی بنویسید</h3>
              <p>اصل اتفاق و مرحله فعلی پرونده را ساده توضیح دهید.</p>
            </div>
            <div className="process-step">
              <span className="step-no">۳</span><div className="step-line" />
              <h3>روش ارتباط را انتخاب کنید</h3>
              <p>متن درخواست آماده می‌شود؛ ارسال نهایی با خود شماست.</p>
            </div>
          </div>
          <p className="consultation-disclaimer">
            ثبت درخواست به معنی پذیرش قطعی پرونده یا تضمین نتیجه نیست. اطلاعات محرمانه و تصاویر اسناد را در فرم عمومی وارد نکنید.
          </p>
        </div>
      </section>


    </main>
  );
}
