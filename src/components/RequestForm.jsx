"use client";

import { useEffect, useState } from "react";
import { trackLeadContact, trackRequestPrepared } from "../lib/google-analytics.mjs";

const CHANNEL_LABELS = { whatsapp: "واتساپ", bale: "بله", rubika: "روبیکا" };
const CHANNEL_MARKS = { whatsapp: "☎", bale: "ب", rubika: "ر" };
const CHANNEL_DESCRIPTIONS = { whatsapp: "گفت‌وگوی مستقیم", bale: "اشتراک‌گذاری متن درخواست", rubika: "اشتراک‌گذاری متن درخواست" };

export default function RequestForm({ services }) {
  const [topic, setTopic] = useState("موضوع پرونده را انتخاب کنید");
  const [city, setCity] = useState("");
  const [details, setDetails] = useState("");
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState("whatsapp");
  const [feedback, setFeedback] = useState("");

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

  async function prepareRequest(event) {
    event.preventDefault();
    const timestamp = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date());
    const message = ["درخواست بررسی اولیه", "زمان تهیه درخواست (به وقت ایران): " + timestamp, "موضوع: " + topic, "شهر: " + (city.trim() || "اعلام نشده"), "شرح کوتاه: " + (details.trim() || "در انتظار توضیحات")].join("\n");
    const channel = channels.find((item) => item.platform === selectedChannel);
    const requestedFrom = new URLSearchParams(window.location.search).get("from");
    const originPage = typeof requestedFrom === "string" && /^\/services\/[a-z0-9-]{1,100}$/.test(requestedFrom) ? requestedFrom : window.location.pathname;

    if (!channel) {
      try {
        await navigator.clipboard.writeText(message);
        setFeedback("متن درخواست کپی شد؛ راه پیام‌رسان در حال حاضر در دسترس نیست.");
      } catch {
        window.prompt("متن درخواست را کپی کنید:", message);
        setFeedback("راه پیام‌رسان در دسترس نیست؛ متن را از پنجره کپی کنید.");
      }
      return;
    }
    trackLeadContact(channel.platform, originPage, "request_form");
    trackRequestPrepared(originPage, channel.platform);
    if (channel.platform === "whatsapp") {
      const destination = new URL(channel.url);
      destination.searchParams.set("text", message);
      window.open(destination.toString(), "_blank", "noopener,noreferrer");
      setFeedback("گفت‌وگوی واتساپ باز شد؛ متن را بازبینی و ارسال کنید.");
      return;
    }

    const shareText = message;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "درخواست بررسی اولیه حقوقی", text: shareText, url: channel.url });
        setFeedback("پنجره اشتراک‌گذاری باز شد؛ در فهرست برنامه‌ها " + CHANNEL_LABELS[channel.platform] + " را انتخاب و ارسال نهایی را انجام دهید.");
        return;
      } catch (error) {
        if (error?.name === "AbortError") {
          setFeedback("اشتراک‌گذاری لغو شد؛ اطلاعات فرم همچنان باقی است.");
          return;
        }
      }
    }

    window.open(channel.url, "_blank", "noopener,noreferrer");
    try {
      await navigator.clipboard.writeText(shareText);
      setFeedback("متن کامل کپی شد و صفحه " + CHANNEL_LABELS[channel.platform] + " باز شد؛ متن را در گفت‌وگو جای‌گذاری کنید.");
    } catch {
      window.prompt("متن درخواست را کپی کنید:", shareText);
      setFeedback("صفحه " + CHANNEL_LABELS[channel.platform] + " باز شد؛ متن را از پنجره کپی کنید.");
    }
  }

  const selected = channels.find((channel) => channel.platform === selectedChannel);
  const channelLabel = selected ? CHANNEL_LABELS[selected.platform] : "پیام‌رسان انتخابی";
  const channelActionLabel = selected?.platform === "whatsapp" ? "بازکردن واتساپ با متن آماده" : selected ? "اشتراک‌گذاری درخواست با " + channelLabel : "انتخاب پیام‌رسان";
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
                <span className="request-channel-copy"><strong>{CHANNEL_LABELS[channel.platform] || channel.label}</strong><small>{CHANNEL_DESCRIPTIONS[channel.platform]}</small></span>
                <span className="request-channel-check" aria-hidden="true">✓</span>
              </label>
            ))}
          </div>
          <small className="request-channel-note">واتساپ متن را مستقیم آماده می‌کند. در بله و روبیکا، گوشی‌های پشتیبان پنجره اشتراک‌گذاری متن را باز می‌کنند؛ در غیر این صورت متن کپی می‌شود. انتخاب گیرنده و ارسال نهایی با شماست.</small>
        </fieldset>
      )}
      <button className="btn btn-submit" type="submit">{channelActionLabel} <span>←</span></button>
      {feedback && <p className="request-channel-feedback" role="status" aria-live="polite">{feedback}</p>}
      <small className="form-hint">هیچ پیامی خودکار ارسال نمی‌شود. اطلاعات محرمانه یا مدارک پرونده را در این فرم وارد نکنید.</small>
    </form>
  );
}
