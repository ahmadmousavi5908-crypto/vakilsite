"use client";

import { useEffect, useRef, useState } from "react";
import {
  CLIENT_INTAKE_AREAS,
  CLIENT_INTAKE_CONSENT_VERSION,
  validateClientIntake,
} from "../../supabase/functions/_shared/client-intake.mjs";
import { CLIENT_INTAKE_AREA_LABELS } from "../lib/client-intake-area-labels.mjs";
import {
  trackClientIntakeFormStarted,
  trackClientIntakeFormViewed,
  trackClientIntakeSubmitted,
} from "../lib/google-analytics.mjs";

const INITIAL_FORM = {
  name: "",
  phone: "",
  legalArea: "",
  city: "",
  consent: false,
  website: "",
};

const VALIDATION_MESSAGES = {
  INVALID_NAME: "نام و نام خانوادگی را به‌درستی وارد کنید.",
  INVALID_PHONE: "شماره تلفن را با ۸ تا ۱۵ رقم معتبر وارد کنید.",
  INVALID_LEGAL_AREA: "حوزه حقوقی را انتخاب کنید.",
  INVALID_CITY: "شهر محل سکونت یا رسیدگی را وارد کنید.",
  CONSENT_REQUIRED: "برای ثبت درخواست، رضایت تماس را تأیید کنید.",
  CONSENT_VERSION_REQUIRED: "نسخه فرم به‌روز نیست؛ صفحه را تازه‌سازی کنید.",
  UNEXPECTED_FIELD: "اطلاعات فرم معتبر نیست؛ صفحه را تازه‌سازی کنید.",
};

const SUCCESS_MESSAGE = "درخواست تماس شما ثبت شد. پس از بررسی، برای هماهنگی با شما تماس گرفته می‌شود.";

function getSubmitErrorMessage(status) {
  if (status === 429) return "از این اتصال در مدت کوتاه درخواست‌های زیادی ثبت شده است. کمی بعد دوباره تلاش کنید.";
  if (status === 403) return "ثبت درخواست از این نشانی مجاز نیست. صفحه را از دامنه اصلی سایت باز کنید.";
  if (status === 503) return "سامانه ثبت درخواست موقتاً در دسترس نیست. از راه‌های تماس پایین صفحه استفاده کنید.";
  return "ثبت درخواست انجام نشد. اطلاعات را بررسی کنید یا از راه‌های تماس موجود استفاده کنید.";
}

export default function CallbackIntakeForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState({ kind: "idle", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const startedRef = useRef(false);
  const submitLockRef = useRef(false);
  const formRef = useRef(null);

  useEffect(() => {
    const node = formRef.current;
    if (!node) return undefined;

    const trackVisibleForm = () => {
      trackClientIntakeFormViewed(window.location.pathname, "consultation_callback");
    };

    if (typeof IntersectionObserver !== "function") {
      const frameId = window.requestAnimationFrame(trackVisibleForm);
      return () => window.cancelAnimationFrame(frameId);
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.35)) {
        trackVisibleForm();
        observer.disconnect();
      }
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (status.kind === "error") setStatus({ kind: "idle", message: "" });
  }

  function trackFirstInteraction() {
    if (startedRef.current) return;
    startedRef.current = true;
    trackClientIntakeFormStarted(window.location.pathname, "consultation_callback");
  }

  async function submitRequest(event) {
    event.preventDefault();
    if (submitLockRef.current) return;

    const payload = {
      name: form.name,
      phone: form.phone,
      legalArea: form.legalArea,
      city: form.city,
      consent: form.consent,
      consentVersion: CLIENT_INTAKE_CONSENT_VERSION,
      website: form.website,
    };
    const validation = validateClientIntake(payload);
    if (!validation.ok) {
      setStatus({
        kind: "error",
        message: VALIDATION_MESSAGES[validation.code] || "اطلاعات واردشده را بررسی کنید.",
      });
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !publishableKey) {
      setStatus({
        kind: "error",
        message: "ثبت آنلاین درخواست در حال حاضر در دسترس نیست. از راه‌های تماس پایین صفحه استفاده کنید.",
      });
      return;
    }

    let endpoint;
    try {
      const baseUrl = new URL(supabaseUrl);
      if (baseUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(baseUrl.hostname)) {
        throw new Error("Insecure Supabase URL");
      }
      endpoint = new URL("/functions/v1/client-intake", baseUrl).toString();
    } catch {
      setStatus({
        kind: "error",
        message: "نشانی سامانه ثبت درخواست معتبر نیست. از راه‌های تماس پایین صفحه استفاده کنید.",
      });
      return;
    }

    const requestBody = validation.honeypot
      ? payload
      : { ...validation.data, website: "" };
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    submitLockRef.current = true;
    setIsSubmitting(true);
    setStatus({ kind: "loading", message: "در حال ثبت درخواست..." });

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: publishableKey,
        },
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
      const result = (await response.json().catch(() => ({}))) || {};

      if (response.status === 201 && result.recorded === true) {
        trackClientIntakeSubmitted(window.location.pathname, "consultation_callback");
        setForm(INITIAL_FORM);
        setStatus({ kind: "success", message: SUCCESS_MESSAGE });
        return;
      }

      if (response.status === 202 && result.accepted === true) {
        setForm(INITIAL_FORM);
        setStatus({ kind: "success", message: SUCCESS_MESSAGE });
        return;
      }

      setStatus({ kind: "error", message: getSubmitErrorMessage(response.status) });
    } catch (error) {
      const message = error?.name === "AbortError"
        ? "زمان پاسخ سامانه طولانی شد. دوباره تلاش کنید یا از راه‌های تماس موجود استفاده کنید."
        : "ارتباط با سامانه ثبت درخواست برقرار نشد. اطلاعات واردشده حفظ شده است.";
      setStatus({ kind: "error", message });
    } finally {
      window.clearTimeout(timeoutId);
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (status.kind === "success") {
    return (
      <div className="request-form callback-intake-form callback-intake-success" role="status" aria-live="polite">
        <div className="form-heading"><span>درخواست ثبت شد</span><small>ثبت موفق</small></div>
        <p>{status.message}</p>
        <a className="text-link" href="#contact">ارسال پیام از طریق پیام‌رسان‌ها <span aria-hidden="true">←</span></a>
      </div>
    );
  }

  return (
    <form
      id="callback-intake-form"
      data-callback-intake-form
      ref={formRef}
      className="request-form callback-intake-form"
      onSubmit={submitRequest}
      onFocusCapture={trackFirstInteraction}
      aria-busy={isSubmitting}
      aria-describedby="callback-intake-privacy"
    >
      <div className="form-heading">
        <span>درخواست تماس تلفنی</span>
        <small>کمتر از ۱ دقیقه</small>
      </div>
      <p className="callback-intake-intro">
        اگر ترجیح می‌دهید دفتر با شما تماس بگیرد، فقط اطلاعات ضروری را وارد کنید. نیازی به شرح پرونده یا ارسال مدرک نیست.
      </p>

      <div className="callback-form-grid">
        <div>
          <label htmlFor="callback-intake-name">نام و نام خانوادگی</label>
          <input
            id="callback-intake-name"
            name="name"
            type="text"
            value={form.name}
            onChange={updateField}
            autoComplete="name"
            minLength={2}
            maxLength={80}
            required
            disabled={isSubmitting}
          />
        </div>
        <div>
          <label htmlFor="callback-intake-phone">شماره تلفن همراه</label>
          <input
            id="callback-intake-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            value={form.phone}
            onChange={updateField}
            autoComplete="tel"
            maxLength={18}
            placeholder="۰۹..."
            required
            disabled={isSubmitting}
          />
        </div>
      </div>

      <label htmlFor="callback-intake-area">حوزه حقوقی</label>
      <select
        id="callback-intake-area"
        name="legalArea"
        value={form.legalArea}
        onChange={updateField}
        required
        disabled={isSubmitting}
      >
        <option value="">انتخاب حوزه حقوقی</option>
        {CLIENT_INTAKE_AREAS.map((slug) => (
          <option value={slug} key={slug}>{CLIENT_INTAKE_AREA_LABELS[slug]}</option>
        ))}
      </select>

      <label htmlFor="callback-intake-city">شهر محل سکونت یا رسیدگی</label>
      <input
        id="callback-intake-city"
        name="city"
        type="text"
        value={form.city}
        onChange={updateField}
        autoComplete="address-level2"
        maxLength={80}
        placeholder="مثلاً اهواز، آبادان، دزفول..."
        required
        disabled={isSubmitting}
      />

      <div className="callback-honeypot" aria-hidden="true">
        <label htmlFor="callback-intake-website">وب‌سایت</label>
        <input
          id="callback-intake-website"
          name="website"
          type="text"
          value={form.website}
          onChange={updateField}
          autoComplete="off"
          tabIndex={-1}
        />
      </div>

      <label className="callback-consent" htmlFor="callback-intake-consent">
        <input
          id="callback-intake-consent"
          name="consent"
          type="checkbox"
          checked={form.consent}
          onChange={updateField}
          required
          disabled={isSubmitting}
        />
        <span>با ثبت فرم، اجازه می‌دهم برای پیگیری همین درخواست با من تماس گرفته شود.</span>
      </label>

      <small id="callback-intake-privacy" className="form-hint">
        نام، شماره تماس، شهر، حوزه درخواست و رضایت شما فقط برای پیگیری استفاده می‌شود و حداکثر تا ۹۰ روز نگهداری خواهد شد. <a href="/privacy" target="_blank" rel="noopener noreferrer">سیاست حریم خصوصی</a> را بخوانید. لطفاً شرح پرونده، کد ملی یا تصویر اسناد را در این فرم وارد نکنید.
      </small>

      <button className="btn btn-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "در حال ثبت درخواست..." : "ثبت درخواست تماس"} <span aria-hidden="true">←</span>
      </button>

      {status.message && (
        <p className="request-channel-feedback callback-intake-status" role={status.kind === "error" ? "alert" : "status"} aria-live="polite">
          {status.message}
        </p>
      )}

      <small className="form-hint">
        ثبت درخواست به معنی پذیرش قطعی وکالت یا تضمین نتیجه نیست.
      </small>
    </form>
  );
}
