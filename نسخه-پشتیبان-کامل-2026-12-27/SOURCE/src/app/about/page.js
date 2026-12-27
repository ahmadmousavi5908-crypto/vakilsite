import "../../styles/non-home-pages.css";
import { preload } from "react-dom";
/* eslint-disable @next/next/no-img-element -- Prebuilt responsive WebP assets avoid unsupported runtime image transforms. */
import Link from "next/link";
import { practiceAreas } from "../../data/practice-areas";
import PublishedWorks from "../../components/PublishedWorks";
import JsonLd from "../../components/JsonLd";
import { getSiteUrl } from "../../lib/site-url.mjs";
import { buildAttorneyProfileSchema } from "../../lib/seo/attorney-profile-schema.mjs";
import { buildBreadcrumbSchema } from "../../lib/seo/breadcrumb-schema.mjs";

const profileImage = "/images/lawyer.jpg";
const profileImageAlt = "تصویر سید احمد موسوی، وکیل پایه یک دادگستری در اهواز";
const PROFILE_IMAGE_SRC = "/images/lawyer.webp";
const PROFILE_IMAGE_SRCSET = "/images/lawyer-384.webp 384w, /images/lawyer-540.webp 540w, /images/lawyer.webp 720w";
const PROFILE_IMAGE_SIZES = "(max-width: 760px) min(420px, calc(100vw - 72px)), 360px";

export const metadata = {
  title: { absolute: "سید احمد موسوی، وکیل پایه یک در اهواز | پروانه ۷۴۵۱۶" },
  description: "معرفی سید احمد موسوی، وکیل پایه یک دادگستری و عضو مرکز وکلای قوه قضائیه؛ شماره پروانه ۷۴۵۱۶، کارشناسی ارشد حقوق جزا و محل فعالیت دفتر در اهواز، خوزستان.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "profile",
    locale: "fa_IR",
    title: "سید احمد موسوی، وکیل پایه یک در اهواز | پروانه ۷۴۵۱۶",
    description: "سید احمد موسوی، وکیل پایه یک دادگستری در اهواز؛ عضو مرکز وکلای قوه قضائیه با شماره پروانه ۷۴۵۱۶.",
    url: "/about",
    images: [{ url: profileImage, alt: profileImageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title: "سید احمد موسوی، وکیل پایه یک در اهواز | پروانه ۷۴۵۱۶",
    description: "معرفی حرفه‌ای سید احمد موسوی در اهواز؛ عضو مرکز وکلای قوه قضائیه با شماره پروانه ۷۴۵۱۶.",
    images: [{ url: profileImage, alt: profileImageAlt }],
  },
};

const siteUrl = getSiteUrl();

const credentials = [
  ["عنوان حرفه‌ای", "وکیل پایه یک دادگستری"],
  ["عضویت حرفه‌ای", "مرکز وکلای قوه قضائیه"],
  ["شماره پروانه وکالت", "74516"],
  ["تحصیلات", "کارشناسی ارشد حقوق جزا"],
  ["فعالیت علمی", "نویسنده مقاله و کتاب"],
  ["محل فعالیت دفتر", "اهواز، استان خوزستان"],
];

const approach = [
  ["۰۱", "شناخت دقیق موضوع", "خواسته، اختلاف، اشخاص مرتبط و مرحله فعلی پرونده به‌صورت جداگانه بررسی می‌شوند."],
  ["۰۲", "مطالعه مدارک و مهلت‌ها", "اسناد و اطلاعات ارائه‌شده، مرجع رسیدگی و مهلت‌های قانونی مرتبط ارزیابی می‌شوند."],
  ["۰۳", "توضیح مسیرهای قابل بررسی", "راهکارهای قانونی متناسب با شرایط پرونده و محدودیت‌های هر مسیر توضیح داده می‌شوند."],
];

export default function AboutPage() {
  preload(PROFILE_IMAGE_SRC, {
    as: "image",
    imageSrcSet: PROFILE_IMAGE_SRCSET,
    imageSizes: PROFILE_IMAGE_SIZES,
    fetchPriority: "high",
  });

  const profileSchema = buildAttorneyProfileSchema(siteUrl);
  const structuredBreadcrumb = siteUrl
    ? buildBreadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", path: "/" },
        { name: "معرفی وکیل" },
      ])
    : null;

  return (
    <main className="practice-page about-page" dir="rtl">
      {profileSchema && <JsonLd data={profileSchema} />}
      {structuredBreadcrumb && <JsonLd data={structuredBreadcrumb} />}
      <header className="article-header">
        <div className="container article-header-inner">
          <Link href="/" className="article-brand">
            خدمات حقوقی
            <span>سید احمد موسوی · اهواز و سراسر ایران</span>
          </Link>
          <Link href="/#contact" className="article-header-cta">ثبت درخواست اولیه <span aria-hidden="true">←</span></Link>
        </div>
      </header>

      <section className="practice-hero about-hero">
        <div className="container">
          <nav className="article-breadcrumb" aria-label="مسیر صفحه">
            <Link href="/">صفحه اصلی</Link><span aria-hidden="true">←</span><span>معرفی وکیل</span>
          </nav>
          <span className="section-kicker">ATTORNEY PROFILE</span>
          <h1>آشنایی با <em>سید احمد موسوی</em></h1>
          <p>اطلاعات حرفه‌ای، تحصیلات و رویکرد بررسی مسائل حقوقی؛ پیش از آنکه درباره مسیر اقدام تصمیم بگیرید.</p>
        </div>
      </section>

      <section className="container about-profile-section" aria-labelledby="about-profile-title">
        <div className="about-profile-card">
          <figure className="about-attorney-photo">
            <img
              src={PROFILE_IMAGE_SRC}
              srcSet={PROFILE_IMAGE_SRCSET}
              sizes={PROFILE_IMAGE_SIZES}
              alt={profileImageAlt}
              width={800}
              height={1000}
              fetchPriority="high"
              decoding="async"
              loading="eager"
            />
            <figcaption className="about-photo-caption">
              <strong>سید احمد موسوی</strong>
              <span>وکیل پایه یک دادگستری</span>
              <small>عضو مرکز وکلای قوه قضائیه</small>
            </figcaption>
          </figure>

          <div className="about-attorney-content">
            <span className="section-kicker">PROFESSIONAL INFORMATION</span>
            <h2 id="about-profile-title">مشخصات حرفه‌ای</h2>
            <p className="about-profile-intro">
              سید احمد موسوی، وکیل پایه یک دادگستری و عضو مرکز وکلای قوه قضائیه، دارای مدرک کارشناسی ارشد حقوق جزا و نویسنده مقاله و کتاب است.
            </p>
            <dl className="about-credentials">
              {credentials.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd dir={label === "شماره پروانه وکالت" ? "ltr" : undefined}>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="about-credential-verification">
              <a
                href="https://hub.23055.ir/search-lawyer"
                target="_blank"
                rel="noopener noreferrer"
              >
                استعلام پروانه در سامانه رسمی مرکز وکلای قوه قضائیه
              </a>
            </p>
          </div>
        </div>
      </section>

      <PublishedWorks />

      <section className="container about-approach-section">
        <div className="about-section-heading">
          <span className="section-kicker">CASE REVIEW APPROACH</span>
          <h2>هر پرونده، نیازمند بررسی متناسب با شرایط خودش است.</h2>
          <p>
            موضوع واقعی اختلاف، اسناد و مدارک، مرحله رسیدگی، مرجع صالح و مهلت‌های قانونی باید در کنار یکدیگر دیده شوند. ثبت درخواست اولیه به معنای پذیرش قطعی وکالت یا تضمین نتیجه پرونده نیست.
          </p>
        </div>
        <div className="about-approach-grid">
          {approach.map(([number, title, description]) => (
            <article key={number}>
              <span className="about-approach-number">{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="about-service-note">
          <strong>محل فعالیت و نحوه ثبت درخواست</strong>
          <p>
            دفتر در اهواز، استان خوزستان مستقر است. امکان ثبت درخواست اولیه از سراسر ایران وجود دارد؛ امکان ارائه خدمت و شیوه همکاری پس از بررسی موضوع، مرجع رسیدگی و شرایط هر پرونده مشخص می‌شود.
          </p>
        </div>
        <div className="about-practice-links" aria-labelledby="about-practice-links-title">
          <div className="about-section-heading">
            <span className="section-kicker">LEGAL PRACTICE AREAS</span>
            <h2 id="about-practice-links-title">حوزه‌های خدمات حقوقی در اهواز و خوزستان</h2>
            <p>برای بررسی دقیق‌تر مسئله، حوزه مرتبط با پرونده را انتخاب کنید. هر صفحه، موضوعات قابل بررسی، مدارک اولیه و مسیرهای قانونی مرتبط را توضیح می‌دهد.</p>
          </div>
          <ul className="practice-topic-list">
            {practiceAreas.map((area) => (
              <li key={area.slug}>
                <Link href={"/services/" + area.slug}>{area.title}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="about-cta">
          <Link href="/#contact">ثبت درخواست بررسی اولیه <span aria-hidden="true">←</span></Link>
          <Link href="/services">مشاهده حوزه‌های خدمات حقوقی</Link>
        </div>
      </section>

      <footer className="article-footer">
        <div className="container">
          <Link href="/">بازگشت به صفحه اصلی</Link>
          <span>معرفی وکیل سید احمد موسوی</span>
        </div>
      </footer>
    </main>
  );
}
