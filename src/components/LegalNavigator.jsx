"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { trackClientIntakeSubmitted } from "../lib/google-analytics.mjs";
import {
  CLIENT_INTAKE_CONSENT_VERSION,
  legalNavigatorAreas,
  legalNavigatorUrgencies,
} from "../data/legal-navigator.mjs";

export default function LegalNavigator() {
  const [areaSlug, setAreaSlug] = useState("legal-consultation");
  const [role, setRole] = useState("");
  const [stage, setStage] = useState("");
  const [urgency, setUrgency] = useState("routine");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");

  const area = useMemo(
    () => legalNavigatorAreas.find((item) => item.slug === areaSlug) || legalNavigatorAreas[0],
    [areaSlug],
  );

  function changeArea(value) {
    setAreaSlug(value);
    const nextArea = legalNavigatorAreas.find((item) => item.slug === value);
    setRole(nextArea?.roles[0] || "");
    setStage(nextArea?.stages[0] || "");
    setFeedback("");
  }

  async function submitRequest(event) {
    event.preventDefault();
    if (submitting) return;
    setFeedback("");

    const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!endpoint || !publishableKey) {
      setFeedback("ثبت آنلاین درخواست در این محیط پیکربندی نشده است. از صفحه تماس سایت برای ارتباط استفاده کنید.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        endpoint.replace(/\/$/, "") + "/functions/v1/client-intake",
        {
          method: "POST",
          headers: {
            apikey: publishableKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            phone,
            legalArea: area.slug,
            city,
            consent,
            consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
            website,
          }),
        },
      );

      const payload = await response.json().catch(() => ({}));
      if (response.status === 429) {
        setFeedback("تعداد درخواست‌های ثبت‌شده از این اتصال زیاد است. کمی بعد دوباره تلاش کنید.");
        return;
      }
      if (!response.ok || payload.accepted !== true) {
        setFeedback("ثبت درخواست انجام نشد. اطلاعات را بررسی کنید و دوباره تلاش کنید؛ در صورت تداوم مشکل از راه تماس سایت استفاده کنید.");
        return;
      }

      if (payload.recorded === true) trackClientIntakeSubmitted();
      setFeedback("درخواست اولیه با موفقیت ثبت شد. دفتر برای پیگیری با شما تماس می‌گیرد؛ ثبت درخواست به معنی پذیرش وکالت یا تعیین وقت قطعی نیست.");
      setName("");
      setPhone("");
      setConsent(false);
      setWebsite("");
    } catch {
      setFeedback("ارتباط با سامانه ثبت درخواست برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="feature-page legal-navigator-page" dir="rtl">
      <header className="feature-nav">
        <Link href="/">← بازگشت به صفحه اصلی</Link>
        <span>MAVIS · راهنمای مسیر حقوقی</span>
      </header>

      <section className="feature-hero">
        <div className="feature-container">
          <span className="section-kicker">MAVIS LEGAL NAVIGATOR</span>
          <h1>پیش از تماس، <em>مسیر مسئله حقوقی‌ات را روشن کن.</em></h1>
          <p>
            موضوع، نقش و مرحله فعلی را مشخص کن؛ ماویس یک چک‌لیست عمومی و مسیر مطالعه مرتبط
            می‌سازد تا برای گفت‌وگو با وکیل آماده‌تر باشی.
          </p>
          <div className="feature-hero-actions">
            <a className="feature-primary" href="#navigator">شروع راهنما ↓</a>
            <Link className="feature-secondary" href="/mavis-offline/index.html">کتابخانه آفلاین ماویس</Link>
            <Link className="feature-secondary" href="/services">همه خدمات حقوقی</Link>
          </div>
        </div>
      </section>

      <section className="feature-container feature-section navigator-form-section" id="navigator">
        <div className="feature-heading">
          <span className="section-kicker">GUIDED LEGAL ROUTE</span>
          <h2>راهنمای انتخاب مسیر حقوقی</h2>
          <p>چهار انتخاب کوتاه؛ بدون شرح پرونده، بارگذاری سند یا محاسبه مهلت قانونی.</p>
        </div>

        <div className="navigator-form feature-form">
          <label htmlFor="navigator-area">۱. موضوع اصلی</label>
          <select id="navigator-area" value={areaSlug} onChange={(event) => changeArea(event.target.value)}>
            {legalNavigatorAreas.map((item) => (
              <option key={item.slug} value={item.slug}>{item.label}</option>
            ))}
          </select>
          <p className="navigator-field-hint">{area.summary}</p>

          <label htmlFor="navigator-role">۲. نقش شما در موضوع</label>
          <select id="navigator-role" value={role || area.roles[0]} onChange={(event) => setRole(event.target.value)}>
            {area.roles.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>

          <label htmlFor="navigator-stage">۳. مرحله فعلی</label>
          <select id="navigator-stage" value={stage || area.stages[0]} onChange={(event) => setStage(event.target.value)}>
            {area.stages.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>

          <label htmlFor="navigator-urgency">۴. وضعیت زمانی</label>
          <select id="navigator-urgency" value={urgency} onChange={(event) => setUrgency(event.target.value)}>
            {legalNavigatorUrgencies.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <p className="navigator-field-hint">این انتخاب فقط اولویت اعلام‌شده شما را نشان می‌دهد و تشخیص فوریت یا محاسبه مهلت قضایی نیست.</p>
        </div>

        <section className="navigator-result navigator-print-area" aria-live="polite" aria-labelledby="navigator-result-title">
          <div className="navigator-result-heading">
            <div>
              <span className="section-kicker">YOUR PREPARATION GUIDE</span>
              <h2 id="navigator-result-title">چک‌لیست آمادگی برای {area.label}</h2>
              <p>{area.summary}</p>
            </div>
            <button type="button" className="feature-secondary navigator-print-button" onClick={() => window.print()}>
              چاپ / ذخیره PDF
            </button>
          </div>

          <div className="navigator-summary-grid">
            <article><span>نقش انتخاب‌شده</span><strong>{role || area.roles[0]}</strong></article>
            <article><span>مرحله انتخاب‌شده</span><strong>{stage || area.stages[0]}</strong></article>
            <article><span>وضعیت زمانی اعلام‌شده</span><strong>{legalNavigatorUrgencies.find((item) => item.value === urgency)?.label}</strong></article>
          </div>

          {urgency !== "routine" && (
            <div className="feature-warning">
              اگر ابلاغیه، جلسه یا اقدام فوری مطرح است، تاریخ و متن دقیق آن باید سریعاً توسط وکیل بررسی شود.
              این راهنما هیچ مهلت قانونی را محاسبه یا تأیید نمی‌کند.
            </div>
          )}

          <div className="navigator-checklist-layout">
            <div>
              <h3>اطلاعات و مدارکی که برای جلسه آماده کنید</h3>
              <ul>{area.checklist.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div>
              <h3>گام‌های بعدی قابل بررسی</h3>
              <ol>{area.nextSteps.map((item) => <li key={item}>{item}</li>)}</ol>
            </div>
          </div>

          <div className="navigator-result-footer">
            <p>این چک‌لیست عمومی است؛ لازم نیست مدارک یا شرح پرونده را در این صفحه وارد کنید.</p>
            <Link className="feature-primary" href={area.servicePath}>مطالعه صفحه خدمت مرتبط ←</Link>
          </div>
        </section>
      </section>

      <section className="ai-workflow navigator-lead-section" id="request-follow-up">
        <div className="feature-container">
          <div className="feature-heading">
            <span className="section-kicker">REQUEST A CALLBACK</span>
            <h2>درخواست پیگیری از دفتر</h2>
            <p>اگر مایل هستید، فقط اطلاعات تماس ضروری را ثبت کنید. انتخاب‌های نقش و مرحله راهنما ذخیره نمی‌شوند.</p>
          </div>

          <form className="feature-form navigator-lead-form" onSubmit={submitRequest} aria-busy={submitting}>
            <div className="navigator-lead-grid">
              <div>
                <label htmlFor="navigator-name">نام و نام خانوادگی</label>
                <input id="navigator-name" name="name" autoComplete="name" maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <div>
                <label htmlFor="navigator-phone">شماره تماس</label>
                <input id="navigator-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="مثلاً ۰۹۱۲..." />
              </div>
              <div>
                <label htmlFor="navigator-city">شهر</label>
                <input id="navigator-city" name="city" autoComplete="address-level2" maxLength={80} required value={city} onChange={(event) => setCity(event.target.value)} placeholder="مثلاً اهواز، آبادان، تهران..." />
              </div>
            </div>

            <div className="navigator-consent">
              <label htmlFor="navigator-consent">
                <input id="navigator-consent" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
                <span>
                  رضایت می‌دهم نام، شماره تماس، حوزه حقوقی انتخاب‌شده و شهرم فقط برای پیگیری همین درخواست ثبت شود.
                  می‌دانم شرح پرونده و مدارک در این فرم دریافت یا ذخیره نمی‌شود و اطلاعات حداکثر تا ۹۰ روز نگهداری و سپس حذف می‌شود.
                </span>
              </label>
            </div>

            <div className="navigator-honeypot" aria-hidden="true">
              <label htmlFor="navigator-website">وب‌سایت</label>
              <input id="navigator-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
            </div>

            <button className="feature-primary" type="submit" disabled={submitting || !consent}>
              {submitting ? "در حال ثبت درخواست..." : "ثبت درخواست پیگیری"}
            </button>
            {feedback && <p className="feature-warning" role="status" aria-live="polite">{feedback}</p>}
            <p className="navigator-privacy-note">
              برای ثبت درخواست، اینترنت لازم است. این فرم فقط پنج داده تأییدشده را دریافت می‌کند؛ متن آزاد، شماره پرونده و فایل ضمیمه ندارد.
              ثبت درخواست به معنی قبول وکالت یا تعیین وقت قطعی نیست.
            </p>
          </form>
        </div>
      </section>

      <section className="feature-container feature-section navigator-faq">
        <div className="feature-heading">
          <span className="section-kicker">CLEAR BOUNDARIES</span>
          <h2>ماویس چه کاری انجام می‌دهد و چه کاری نه؟</h2>
        </div>
        <div className="ai-steps">
          <div><b>۱</b><h3>مسیر عمومی</h3><p>موضوع و مرحله را دسته‌بندی می‌کند و چک‌لیست عمومی می‌سازد.</p></div>
          <div><b>۲</b><h3>بدون تشخیص پرونده</h3><p>شانس موفقیت، مهلت قضایی یا راهبرد اختصاصی تعیین نمی‌کند.</p></div>
          <div><b>۳</b><h3>حفظ حریم خصوصی</h3><p>انتخاب‌های راهنما در همین صفحه می‌مانند؛ فقط با رضایت، اطلاعات تماس محدود ثبت می‌شود.</p></div>
        </div>
        <div className="feature-warning">
          اگر خطر فوری برای جان یا آزادی شخص وجود دارد، منتظر پاسخ این ابزار نمانید و از مسیرهای رسمی و فوری مربوط استفاده کنید.
          برای هر مهلت، متن ابلاغیه و قانون معتبر باید جداگانه بررسی شود.
        </div>
      </section>

      <footer className="feature-footer">
        <Link href="/">صفحه اصلی</Link>
        <span>ماویس ابزار راهنمای عمومی است و جایگزین بررسی وکیل نیست.</span>
      </footer>
    </main>
  );
}
