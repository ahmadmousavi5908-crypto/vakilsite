"use client";

import { useEffect, useState } from "react";
import { trackGenerateLead, trackLeadContact, trackRequestPrepared } from "../lib/google-analytics.mjs";

const CHANNEL_LABELS = { whatsapp: "واتساپ", bale: "بله", rubika: "روبیکا" };
const CHANNEL_MARKS = { whatsapp: "W", bale: "ب", rubika: "ر" };

export default function RequestForm({ services }) {
  const [topic, setTopic] = useState("موضوع پرونده را انتخاب کنید");
  const [city, setCity] = useState("");
  const [details, setDetails] = useState("");
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState("whatsapp");
  const [callbackName, setCallbackName] = useState("");
  const [callbackPhone, setCallbackPhone] = useState("");
  const [callbackConsent, setCallbackConsent] = useState(false);
  const [callbackWebsite, setCallbackWebsite] = useState("");
  const [callbackStartedAt] = useState(() => Date.now());
  const [callbackBusy, setCallbackBusy] = useState(false);
  const [callbackStatus, setCallbackStatus] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/social-links", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        if (!Array.isArray(data.channels)) return;
        setChannels(data.channels);
        setSelectedChannel((current) => data.channels.some((channel) => channel.platform === current) ? current : data.channels[0]?.platform || "");
      }).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const requestedTopic = params.get("service");
    if (requestedTopic && requestedTopic.trim() && requestedTopic.trim().length <= 120) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Apply the service context from the URL once after hydration.
      setTopic(requestedTopic.trim());
    }
    function handleServiceSelection(event) {
      if (typeof event.detail === "string" && event.detail.trim()) {
        setTopic(event.detail);
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
      }
    }
    function handleCitySelection(event) {
      if (typeof event.detail === "string" && event.detail.trim()) {
        setCity(event.detail.trim());
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    window.addEventListener("vakilsite:service-selected", handleServiceSelection);
    window.addEventListener("vakilsite:city-selected", handleCitySelection);
    return () => {
      controller.abort();
      window.removeEventListener("vakilsite:service-selected", handleServiceSelection);
      window.removeEventListener("vakilsite:city-selected", handleCitySelection);
    };
  }, []);

  function prepareRequest(event) {
    event.preventDefault();
    const timestamp = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date());
    const message = ["درخواست بررسی اولیه", "زمان تهیه درخواست (به وقت ایران): " + timestamp, "موضوع: " + topic, "شهر: " + (city.trim() || "اعلام نشده"), "شرح کوتاه: " + (details.trim() || "در انتظار توضیحات")].join("\n");
    const channel = channels.find((item) => item.platform === selectedChannel);
    const requestedFrom = new URLSearchParams(window.location.search).get("from");
    const originPage = typeof requestedFrom === "string" && /^\/services\/[a-z0-9-]{1,100}$/.test(requestedFrom) ? requestedFrom : window.location.pathname;

    if (!channel) {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(message).then(() => window.alert("متن درخواست کپی شد. راه پیام‌رسان در حال حاضر در دسترس نیست.")).catch(() => window.prompt("متن درخواست را کپی کنید:", message));
      else window.prompt("متن درخواست را کپی کنید:", message);
      return;
    }
    trackLeadContact(channel.platform, originPage, "request_form");
    trackRequestPrepared(originPage, channel.platform);
    let destination = channel.url;
    if (channel.platform === "whatsapp") {
      const url = new URL(channel.url);
      url.searchParams.set("text", message);
      destination = url.toString();
    }
    window.open(destination, "_blank", "noopener,noreferrer");
    if (channel.platform !== "whatsapp") {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(message).then(() => window.alert("متن درخواست کپی شد؛ آن را در گفت‌وگوی " + CHANNEL_LABELS[channel.platform] + " جای‌گذاری و ارسال کنید.")).catch(() => window.prompt("متن درخواست را کپی کنید:", message));
      else window.prompt("متن درخواست را کپی کنید:", message);
    }
  }

  async function submitCallbackRequest() {
    if (!callbackConsent) {
      setCallbackStatus("برای ثبت درخواست تماس، رضایت خود را تأیید کنید.");
      return;
    }
    if (callbackName.trim().length < 2 || !callbackPhone.trim()) {
      setCallbackStatus("نام و شماره همراه را وارد کنید.");
      return;
    }
    if (topic === "موضوع پرونده را انتخاب کنید") {
      setCallbackStatus("ابتدا موضوع درخواست را انتخاب کنید.");
      return;
    }
    setCallbackBusy(true);
    setCallbackStatus("");
    try {
      const response = await fetch("/api/consultation-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: callbackName,
          phone: callbackPhone,
          city,
          practiceArea: topic,
          sourcePath: window.location.pathname,
          preferredChannel: ["whatsapp", "bale", "rubika"].includes(selectedChannel) ? selectedChannel : "whatsapp",
          consent: callbackConsent,
          website: callbackWebsite,
          startedAt: callbackStartedAt,
        }),
      });
      if (!response.ok) throw new Error(response.status === 429 ? "rate_limited" : "unavailable");
      trackGenerateLead(window.location.pathname, "callback_form");
      setCallbackName("");
      setCallbackPhone("");
      setCallbackConsent(false);
      setCallbackStatus("درخواست تماس شما با موفقیت ثبت شد. دفتر برای هماهنگی مشاوره با شما تماس می‌گیرد.");
    } catch (error) {
      setCallbackStatus(error.message === "rate_limited"
        ? "تعداد درخواست‌های پیاپی زیاد است؛ کمی بعد دوباره تلاش کنید."
        : "ثبت درخواست انجام نشد. می‌توانید از پیام‌رسان انتخابی استفاده کنید.");
    } finally {
      setCallbackBusy(false);
    }
  }

  const selected = channels.find((channel) => channel.platform === selectedChannel);
  const channelLabel = selected ? CHANNEL_LABELS[selected.platform] : "پیام‌رسان انتخابی";
  return (
    <form className="request-form" onSubmit={prepareRequest}>
      <div className="form-heading"><span>فرم درخواست اولیه</span><small>حدود ۱ دقیقه</small></div>
      <label htmlFor="request-topic">موضوع درخواست</label>
      <select id="request-topic" value={topic} onChange={(event) => setTopic(event.target.value)} required>
        <option value="موضوع پرونده را انتخاب کنید" disabled>موضوع پرونده را انتخاب کنید</option>
        {!services.some((service) => service.title === topic) && topic !== "موضوع پرونده را انتخاب کنید" && <option value={topic}>{topic}</option>}
        {services.map((service) => <option key={service.n} value={service.title}>{service.title}</option>)}
        <option value="سایر موضوعات حقوقی">سایر موضوعات حقوقی</option>
      </select>
      <label htmlFor="request-city">شهر محل سکونت یا رسیدگی</label>
      <input id="request-city" value={city} onChange={(event) => setCity(event.target.value)} placeholder="مثلاً آبادان، دزفول، اهواز..." autoComplete="address-level2" />
      <label htmlFor="request-details">شرح کوتاه مسئله <span className="optional">(اختیاری)</span></label>
      <textarea id="request-details" value={details} onChange={(event) => setDetails(event.target.value)} rows="4" maxLength={1200} placeholder="در چند جمله بگویید چه اتفاقی افتاده و پرونده در چه مرحله‌ای است..." />
      {channels.length > 0 && (
        <fieldset className="request-channel-picker">
          <legend>روش ارسال درخواست را انتخاب کنید</legend>
          <div className="request-channel-options">
            {channels.map((channel) => (
              <label className={"request-channel-option" + (selectedChannel === channel.platform ? " is-selected" : "")} key={channel.platform}>
                <input type="radio" name="request-channel" value={channel.platform} checked={selectedChannel === channel.platform} onChange={() => setSelectedChannel(channel.platform)} />
                <span className={"request-channel-mark request-channel-mark-" + channel.platform} aria-hidden="true">{CHANNEL_MARKS[channel.platform]}</span>
                <span>{CHANNEL_LABELS[channel.platform] || channel.label}</span>
              </label>
            ))}
          </div>
          <small className="request-channel-note">در واتساپ متن آماده می‌شود؛ در بله و روبیکا متن کپی می‌شود تا خودتان در گفت‌وگو ارسال کنید.</small>
        </fieldset>
      )}
      <button className="btn btn-submit" type="submit">آماده‌سازی درخواست در {channelLabel} <span>←</span></button>
      <details className="callback-request">
        <summary>ترجیح می‌دهید دفتر با شما تماس بگیرد؟</summary>
        <div className="callback-request-fields">
          <label htmlFor="callback-name">نام و نام خانوادگی</label>
          <input id="callback-name" value={callbackName} onChange={(event) => setCallbackName(event.target.value)} autoComplete="name" maxLength={80} />
          <label htmlFor="callback-phone">شماره همراه شما</label>
          <input id="callback-phone" type="tel" inputMode="tel" value={callbackPhone} onChange={(event) => setCallbackPhone(event.target.value)} autoComplete="tel" placeholder="۰۹۱۲۱۲۳۴۵۶۷" maxLength={20} />
          <div className="callback-honeypot" aria-hidden="true">
            <label htmlFor="callback-website">وب‌سایت</label>
            <input id="callback-website" value={callbackWebsite} onChange={(event) => setCallbackWebsite(event.target.value)} tabIndex={-1} autoComplete="off" />
          </div>
          <label className="callback-consent">
            <input type="checkbox" checked={callbackConsent} onChange={(event) => setCallbackConsent(event.target.checked)} />
            <span>موافقم دفتر برای هماهنگی مشاوره با من تماس بگیرد. اطلاعات تماس فقط برای پیگیری همین درخواست استفاده می‌شود.</span>
          </label>
          <button className="callback-submit" type="button" onClick={submitCallbackRequest} disabled={callbackBusy}>
            {callbackBusy ? "در حال ثبت..." : "ثبت درخواست تماس"}
          </button>
          <p className="callback-status" role="status" aria-live="polite">{callbackStatus}</p>
          <small>در این بخش شرح پرونده یا مدارک دریافت نمی‌شود.</small>
        </div>
      </details>

      <small className="form-hint">هیچ پیامی خودکار ارسال نمی‌شود. اطلاعات محرمانه یا مدارک پرونده را در این فرم وارد نکنید.</small>
    </form>
  );
}
