"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  businessLegalReadinessAnswers,
  businessLegalReadinessSections,
  BUSINESS_READINESS_TOTAL_QUESTIONS,
} from "../data/business-legal-readiness.mjs";

export default function BusinessLegalReadiness() {
  const [answers, setAnswers] = useState({});

  const questions = useMemo(
    () => businessLegalReadinessSections.flatMap((section) => section.questions.map((question) => ({
      ...question,
      sectionTitle: section.title,
    }))),
    [],
  );

  const answeredCount = Object.keys(answers).length;
  const reviewItems = questions.filter((question) => ["no", "unsure"].includes(answers[question.id]));
  const unresolvedCount = reviewItems.length;

  function updateAnswer(questionId, value) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
  }

  function resetAnswers() {
    setAnswers({});
  }

  return (
    <main className="feature-page business-readiness-page" dir="rtl">
      <section className="feature-hero business-readiness-hero">
        <span className="section-kicker">MAVIS BUSINESS READINESS</span>
        <h1>چک‌لیست آمادگی حقوقی کسب‌وکار</h1>
        <p>
          در چند دقیقه، اسناد و فرایندهای مهم کسب‌وکار را مرور کنید. این ابزار به شما کمک می‌کند
          موارد نیازمند تکمیل یا بررسی را پیدا کنید و به صفحه خدمت مرتبط برسید.
        </p>
        <div className="business-readiness-summary" aria-live="polite">
          <span><strong>{answeredCount.toLocaleString("fa-IR")}</strong> از {BUSINESS_READINESS_TOTAL_QUESTIONS.toLocaleString("fa-IR")} پرسش پاسخ داده شده</span>
          <span><strong>{unresolvedCount.toLocaleString("fa-IR")}</strong> مورد با پاسخ منفی یا نامطمئن</span>
        </div>
      </section>

      <div className="business-readiness-print-header">
        <h1>چک‌لیست آمادگی حقوقی کسب‌وکار</h1>
        <p>گزارش عمومی بر اساس پاسخ‌های انتخابی شما؛ برای بررسی تخصصی، اسناد باید جداگانه ارزیابی شوند.</p>
      </div>

      <section className="feature-section business-readiness-intro">
        <div className="feature-heading">
          <span className="section-kicker">HOW TO USE</span>
          <h2>برای هر مورد، نزدیک‌ترین پاسخ را انتخاب کنید</h2>
          <p>اگر موضوعی در کسب‌وکار شما وجود ندارد، گزینه «کاربرد ندارد» را بزنید. پاسخ‌ها فقط در همین صفحه و حافظه مرورگر پردازش می‌شوند و به سرور ارسال یا ذخیره نمی‌شوند.</p>
        </div>
      </section>

      <section className="business-readiness-groups" aria-label="چک‌لیست آمادگی حقوقی">
        {businessLegalReadinessSections.map((section) => (
          <section className="business-readiness-group" key={section.id} aria-labelledby={section.id}>
            <header>
              <span className="section-kicker">BUSINESS CHECKLIST</span>
              <h2 id={section.id}>{section.title}</h2>
              <p>{section.description}</p>
            </header>
            {section.questions.map((question) => (
              <fieldset className="business-readiness-question" key={question.id}>
                <legend>{question.question}</legend>
                <div className="business-readiness-options">
                  {businessLegalReadinessAnswers.map((answer) => (
                    <label className={answers[question.id] === answer.value ? "is-selected" : ""} key={answer.value}>
                      <input
                        type="radio"
                        name={question.id}
                        value={answer.value}
                        checked={answers[question.id] === answer.value}
                        onChange={() => updateAnswer(question.id, answer.value)}
                      />
                      <span>{answer.label}</span>
                    </label>
                  ))}
                </div>
                {["no", "unsure"].includes(answers[question.id]) && (
                  <p className="business-readiness-action">{question.action}</p>
                )}
              </fieldset>
            ))}
          </section>
        ))}
      </section>

      <section className="feature-section business-readiness-report" aria-live="polite">
        <div className="feature-heading">
          <span className="section-kicker">YOUR ACTION LIST</span>
          <h2>خلاصه موارد نیازمند پیگیری</h2>
          <p>این فهرست بر اساس پاسخ‌های انتخابی شما ساخته می‌شود؛ امتیاز ریسک یا نظر حقوقی درباره وضعیت واقعی کسب‌وکار نیست.</p>
        </div>

        {reviewItems.length > 0 ? (
          <ol className="business-readiness-actions">
            {reviewItems.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.question}</strong>
                  <p>{item.sectionTitle}</p>
                  <p>{answers[item.id] === "no" ? "پاسخ: خیر" : "پاسخ: مطمئن نیستم"}</p>
                  <p>{item.action}</p>
                </div>
                <Link href={item.servicePath}>مشاهده خدمت مرتبط ←</Link>
              </li>
            ))}
          </ol>
        ) : answeredCount > 0 ? (
          <p className="business-readiness-empty">در پاسخ‌های ثبت‌شده، مورد منفی یا نامطمئنی انتخاب نشده است. این نتیجه به معنی نبود ریسک یا تأیید حقوقی اسناد نیست.</p>
        ) : (
          <p className="business-readiness-empty">پس از پاسخ به پرسش‌ها، فهرست اقدام‌های پیشنهادی در این قسمت نمایش داده می‌شود.</p>
        )}

        <div className="business-readiness-report-actions">
          <button type="button" className="feature-primary" onClick={() => window.print()} disabled={answeredCount === 0}>
            چاپ یا ذخیره گزارش PDF
          </button>
          <button type="button" className="feature-secondary" onClick={resetAnswers} disabled={answeredCount === 0}>
            پاک کردن پاسخ‌ها
          </button>
          <Link className="feature-secondary" href="/services/legal-consultation">مشاهده مسیر مشاوره حقوقی</Link>
        </div>
      </section>

      <section className="feature-section business-readiness-disclaimer">
        <h2>یک نکته مهم</h2>
        <p>
          این چک‌لیست عمومی است و جایگزین بررسی قراردادها، اسناد، ابلاغیه‌ها یا مشاوره حقوقی متناسب با شرایط شما نیست.
          از این ابزار برای محاسبه مهلت قانونی، پیش‌بینی نتیجه دعوا یا تصمیم‌گیری درباره اقدام قضایی استفاده نکنید.
          در صورت وجود ابلاغیه یا مهلت نزدیک، متن ابلاغیه و تاریخ دریافت باید جداگانه بررسی شود.
        </p>
      </section>

      <footer className="feature-footer">
        <Link href="/services">مشاهده همه حوزه‌های خدمات حقوقی</Link>
        <Link href="/ai-assistant">بازگشت به دستیار هوشمند ماویس</Link>
      </footer>
    </main>
  );
}
