import "../../../styles/non-home-pages.css";
import Link from "next/link";
import JsonLd from "../../../components/JsonLd";
import { getSiteUrl } from "../../../lib/site-url.mjs";
import { buildBreadcrumbSchema } from "../../../lib/seo/breadcrumb-schema.mjs";
import { buildItemListSchema, buildKhuzestanRegionalServiceSchema, buildSchemaGraph } from "../../../lib/seo/structured-content-schema.mjs";
import { AHVAZ_NEIGHBORHOODS, KHUZESTAN_SERVICE_AREAS } from "../../../data/khuzestan-service-areas.js";

const regionalDescription = "سید احمد موسوی، وکیل پایه یک دادگستری با پروانه ۷۴۵۱۶؛ دفتر در اهواز و بررسی اولیه دعاوی کیفری، ملکی، خانواده، ثبتی، قراردادها و امور تجاری در خوزستان.";

export const metadata = {
  title: { absolute: "وکیل در اهواز و خوزستان | سید احمد موسوی" },
  description: regionalDescription,
  alternates: { canonical: "/locations/khuzestan" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/locations/khuzestan",
    title: "وکیل در اهواز و خوزستان | سید احمد موسوی، وکیل پایه یک",
    description: regionalDescription,
    siteName: "وکیل سید احمد موسوی",
    images: [{ url: "/images/lawyer.jpg", alt: "تصویر سید احمد موسوی، وکیل پایه یک دادگستری در اهواز" }],
  },
  twitter: {
    card: "summary",
    title: "وکیل در اهواز و خوزستان | سید احمد موسوی، وکیل پایه یک",
    description: regionalDescription,
    images: [{ url: "/images/lawyer.jpg", alt: "تصویر سید احمد موسوی، وکیل پایه یک دادگستری در اهواز" }],
  },
};

export default function KhuzestanLocationPage() {
  const siteUrl = getSiteUrl();
  const structuredBreadcrumb = siteUrl
    ? buildBreadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", path: "/" },
        { name: "مناطق تحت پوشش" },
      ])
    : null;
  const structuredService = siteUrl ? buildKhuzestanRegionalServiceSchema(siteUrl) : null;
  const structuredCities = siteUrl
    ? buildItemListSchema(siteUrl + "/locations/khuzestan", {
        id: "khuzestan-cities",
        name: "شهرها و شهرستان‌های قابل انتخاب در فرم درخواست",
        items: KHUZESTAN_SERVICE_AREAS.map((name) => ({ type: "Place", name })),
      })
    : null;
  const structuredNeighborhoods = siteUrl
    ? buildItemListSchema(siteUrl + "/locations/khuzestan", {
        id: "ahvaz-neighborhoods",
        name: "محدوده‌های شهری اهواز",
        items: AHVAZ_NEIGHBORHOODS.map((name) => ({ type: "Place", name })),
      })
    : null;
  const structuredData = buildSchemaGraph(
    structuredBreadcrumb,
    structuredService,
    structuredCities,
    structuredNeighborhoods,
  );

  return <main className="practice-page" dir="rtl">
    {structuredData && <JsonLd data={structuredData} />}
    <header className="article-header"><div className="container article-header-inner">
      <Link href="/" className="article-brand">خدمات حقوقی <span>سید احمد موسوی · دفتر اهواز</span></Link>
      <Link href="/#contact" className="article-header-cta">ثبت درخواست اولیه ←</Link>
    </div></header>

    <section className="practice-hero"><div className="container">
      <div className="article-breadcrumb"><Link href="/">صفحه اصلی</Link><span>←</span><span>مناطق تحت پوشش</span></div>
      <span className="section-kicker">LEGAL SERVICES · KHUZESTAN</span>
      <h1>وکیل در اهواز و خوزستان<br/><em>سید احمد موسوی، وکیل پایه یک دادگستری</em></h1>
      <p>سید احمد موسوی، وکیل پایه یک دادگستری و عضو مرکز وکلای قوه قضائیه، دارای کارشناسی ارشد حقوق جزا و شماره پروانه وکالت ۷۴۵۱۶ است. دفتر فعالیت در اهواز، استان خوزستان مستقر است. این صفحه محدوده‌های درخواست را معرفی می‌کند و به معنی وجود شعبه در شهرهای دیگر نیست. برای بررسی اولیه، شهر محل پرونده و موضوع درخواست را مشخص کنید؛ امکان پذیرش و شیوه ارائه خدمت پس از بررسی مدارک، مرجع رسیدگی و شرایط پرونده تعیین می‌شود. <Link href="/about">مشاهده مشخصات حرفه‌ای و سوابق علمی</Link> · <a href="https://hub.23055.ir/search-lawyer" target="_blank" rel="noopener noreferrer">استعلام پروانه در سامانه رسمی مرکز وکلا</a>.</p>
    </div></section>

    <section className="container practice-list-section">
      <div className="practice-library-note">
        <h2 id="khuzestan-cities-title">شهرها و شهرستان‌های قابل انتخاب در فرم درخواست</h2>
        <p>اگر محل پرونده یا مرجع رسیدگی شما در یکی از مناطق زیر است، همان منطقه را در درخواست اولیه انتخاب کنید. این فهرست برای مشخص‌کردن محل پرونده و هماهنگی اولیه است؛ دفتر فیزیکی در اهواز قرار دارد و فهرست مناطق به معنی وجود دفتر یا شعبه مستقل در هر شهر نیست.</p>
      </div>
      <ul className="practice-city-list" aria-labelledby="khuzestan-cities-title">{KHUZESTAN_SERVICE_AREAS.map((area) => <li key={area}>{area}</li>)}</ul>

      <div className="practice-library-note">
        <h2 id="ahvaz-neighborhoods-title">محدوده‌های شهری اهواز</h2>
        <p>برای جست‌وجوهایی مانند «وکیل کیانپارس اهواز» یا «وکیل کیان پارس»، «وکیل امانیه اهواز»، «وکیل زیتون اهواز»، «وکیل زیتون کارمندی اهواز» و «وکیل گلستان اهواز»، محل سکونت یا پرونده را دقیق مشخص کنید. دفتر در اهواز مستقر است؛ نام محله‌ها محدوده‌های شهری را نشان می‌دهد و به معنی وجود دفتر مستقل در هر محله نیست.</p>
        <ul className="practice-city-list" aria-labelledby="ahvaz-neighborhoods-title">{AHVAZ_NEIGHBORHOODS.map((neighborhood) => <li key={neighborhood}>{neighborhood}</li>)}</ul>
        <p>عبارت‌هایی مانند «وکیل پایه یک اهواز»، «وکیل ملکی اهواز»، «وکیل کیفری اهواز»، «وکیل خانواده اهواز»، «وکیل خوب در اهواز»، «وکیل متخصص اهواز» و «وکیل باتجربه در اهواز» نیازهای جست‌وجوی متفاوتی را نشان می‌دهند. «بهترین وکیل اهواز» نیز یک عبارت جست‌وجوست، نه ادعای برتری درباره یک شخص. برای انتخاب، اعتبار پروانه، تخصص مرتبط با موضوع، تجربه قابل بررسی، بررسی دقیق مدارک و شفافیت در حدود خدمات و هزینه را بسنجید.</p>
      </div>

      <div className="practice-library-note">
        <h2>درخواست از آبادان، خرمشهر و دیگر شهرهای استان</h2>
        <p>جست‌وجوهایی مانند «بهترین وکیل آبادان» یا «بهترین وکیل خرمشهر» معمولاً به محل پرونده، نوع دعوا و نیاز به حضور در مرجع رسیدگی مربوط‌اند. امکان ارسال درخواست اولیه از شهرهای خوزستان وجود دارد؛ اما پذیرش پرونده، نحوه همکاری و نیاز به حضور حضوری پس از بررسی موضوع، مدارک و مرجع رسیدگی مشخص می‌شود. دفتر فیزیکی در اهواز است و در شهرهای دیگر شعبه‌ای اعلام نشده است.</p>
      </div>

      <div className="practice-library-note">
        <h2>حوزه‌های حقوقی قابل بررسی</h2>
        <p>درخواست اولیه می‌تواند درباره اختلافات خانواده مانند مهریه، نفقه، طلاق و حضانت؛ موضوعات کیفری مانند شکایت، اتهام و دفاع؛ دعاوی ملکی؛ امور ثبتی و اسناد رسمی؛ قراردادها و تعهدات؛ مطالبات و اجرای احکام؛ روابط کار و تأمین اجتماعی؛ اختلافات اداری و مالیاتی؛ بیمه و مسئولیت؛ موضوعات تجاری و اختلافات شرکت‌ها؛ یا ارث، ترکه و امور حسبی باشد. عنوان دقیق موضوع و امکان ارائه خدمت پس از بررسی مدارک و شرایط پرونده مشخص می‌شود.</p>
        <p>برای آشنایی با مسیر هر موضوع، صفحه‌های <Link href="/services/family-law">حقوق خانواده</Link>، <Link href="/services/criminal-law">دعاوی کیفری</Link>، <Link href="/services/property-law">دعاوی ملکی</Link>، <Link href="/services/registration-law">دعاوی ثبتی و اسناد رسمی</Link>، <Link href="/services/contracts-and-obligations">قراردادها و تعهدات</Link>، <Link href="/services/claims-and-enforcement">مطالبات و اجرای احکام</Link>، <Link href="/services/labor-social-security">دعاوی کار و تأمین اجتماعی</Link>، <Link href="/services/administrative-law">دعاوی اداری و دیوان عدالت اداری</Link>، <Link href="/services/tax-law">دعاوی مالیاتی</Link>، <Link href="/services/insurance-liability">دعاوی بیمه و مسئولیت</Link>، <Link href="/services/commercial-law">دعاوی تجاری و شرکت‌ها</Link>، <Link href="/services/inheritance-estate">ارث و امور حسبی</Link> و <Link href="/services/legal-consultation">مشاوره و بررسی اولیه پرونده</Link> را مطالعه کنید.</p>
      </div>

      <div className="practice-library-note">
        <h2>برای بررسی اولیه چه اطلاعاتی آماده کنید؟</h2>
        <ul className="practice-check-list">
          <li>شهر محل پرونده و مرجع رسیدگی یا شعبه، اگر مشخص است.</li>
          <li>موضوع دقیق اختلاف و مرحله فعلی پرونده؛ مانند دادسرا، دادگاه یا اجرای احکام.</li>
          <li>تاریخ ابلاغ، جلسه یا مهلت قانونی بعدی، اگر وجود دارد.</li>
        </ul>
        <p>اطلاعات هویتی حساس، شماره پرونده و اسناد محرمانه را در فرم عمومی وارد نکنید. در صورت نیاز، روش مناسب تبادل مدارک پس از هماهنگی اعلام می‌شود.</p>
        <div><Link href="/services">مشاهده همه حوزه‌های خدمات حقوقی ←</Link><Link href="/#contact">ثبت درخواست بررسی اولیه ←</Link></div>
      </div>

      <div className="practice-library-note practice-faq">
        <h2>پرسش‌های متداول درباره خدمات در خوزستان</h2>
        <details className="faq-item">
          <summary>آیا در همه شهرهای فهرست دفتر یا شعبه دارید؟</summary>
          <p>خیر. دفتر فعالیت در اهواز مستقر است. شهرهای فهرست، محدوده‌های درخواست اولیه و محل احتمالی پرونده را مشخص می‌کنند و به معنی وجود شعبه فیزیکی در آن شهرها نیستند.</p>
        </details>
        <details className="faq-item">
          <summary>اگر پرونده من در آبادان، دزفول یا شهر دیگری باشد، می‌توانم درخواست بدهم؟</summary>
          <p>بله، می‌توانید درخواست اولیه ارسال کنید. امکان پذیرش، شیوه همکاری و نیاز به حضور حضوری پس از بررسی موضوع، مدارک و مرجع رسیدگی مشخص می‌شود.</p>
        </details>
        <details className="faq-item">
          <summary>آیا انتخاب شهر در فرم به معنی پذیرش قطعی پرونده است؟</summary>
          <p>خیر. انتخاب شهر فقط برای شناخت محل پرونده است. پذیرش و حدود خدمات پس از بررسی شرایط پرونده اعلام می‌شود.</p>
        </details>
      </div>
    </section>

    <footer className="article-footer"><div className="container"><Link href="/">بازگشت به صفحه اصلی</Link><span>دفتر در اهواز · بررسی درخواست از سراسر خوزستان</span></div></footer>
  </main>;
}
