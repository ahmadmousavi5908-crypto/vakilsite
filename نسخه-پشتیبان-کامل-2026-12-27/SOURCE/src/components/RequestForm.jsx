"use client";

import { useEffect, useRef, useState } from "react";
import { trackLeadContact, trackRequestFormViewed, trackRequestPrepared } from "../lib/google-analytics.mjs";
import { getRequestOriginPage } from "../lib/request-form-origin.mjs";
import { loadPublicSocialLinks } from "../lib/public-social-links-client.mjs";
import { buildFallbackPublicContactChannels, mergePublicContactChannels } from "../lib/contact-channels.mjs";

const CHANNEL_LABELS = { whatsapp: "واتساپ", bale: "بله", rubika: "روبیکا" };
const CHANNEL_DESCRIPTIONS = { whatsapp: "گفت‌وگوی مستقیم", bale: "کپی متن و بازکردن صفحه بله", rubika: "کپی متن و بازکردن صفحه روبیکا" };

function copyTextSynchronously(value) {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.setAttribute("aria-hidden", "true");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-10000px";
  field.style.opacity = "0.01";
  document.body.appendChild(field);
  field.focus({ preventScroll: true });
  field.select();
  field.setSelectionRange(0, field.value.length);
  let copied = false;
  try { copied = document.execCommand("copy"); } catch {}
  field.remove();
  return copied;
}

function ChannelIcon({ platform }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (platform === "rubika") return <svg {...common}><path d="M12 2.75 20 7.35v9.3L12 21.25 4 16.65v-9.3L12 2.75Z" /><path d="m4 7.35 8 4.65 8-4.65M12 12v9.25M8 5.05l8 4.6" /></svg>;
  if (platform === "bale") return <svg {...common}><path d="M20 11a8 8 0 0 1-8 8H5l1.2-3.1A8 8 0 1 1 20 11Z" /><text x="12" y="15.7" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor" stroke="none">ب</text></svg>;
  return <svg {...common}><path d="M20.2 11.6a8.2 8.2 0 0 1-12.1 7.2L3 20l1.3-4.8a8.2 8.2 0 1 1 15.9-3.6Z" /><path d="M8.3 7.9c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4 0 .7.5.8 1.2 1.5 2.1 2 .3.2.5.2.7-.1l.8-.9c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.6-.5.4-1.2.6-1.9.4-1-.2-2.2-.8-3.4-1.9-1.4-1.2-2.3-2.7-2.6-3.7-.3-.9 0-1.7.5-2.3Z" /></svg>;
}

export default function RequestForm({ services }) {
  const [topic, setTopic] = useState("موضوع پرونده را انتخاب کنید");
  const [city, setCity] = useState("");
  const [details, setDetails] = useState("");
  const [channels, setChannels] = useState(() => buildFallbackPublicContactChannels().filter((channel) => channel.platform !== "phone"));
  const [selectedChannel, setSelectedChannel] = useState("whatsapp");
  const hasUserSelectedChannelRef = useRef(false);
  const [feedback, setFeedback] = useState("");
  const [manualCopyMessage, setManualCopyMessage] = useState("");
  const [manualCopyChannel, setManualCopyChannel] = useState(null);
  const [manualCopyOriginPage, setManualCopyOriginPage] = useState("/");
  const [isPreparing, setIsPreparing] = useState(false);
  const submissionLockRef = useRef(false);
  const lastSubmissionAtRef = useRef(0);
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    loadPublicSocialLinks()
      .then((data) => {
        if (!active || !Array.isArray(data.channels)) return;
        const requestChannels = mergePublicContactChannels(data.channels, data.links).filter((channel) => channel?.platform !== "phone");
        setChannels(requestChannels);
        setSelectedChannel((current) => {
          const currentChannelAvailable = requestChannels.some((channel) => channel.platform === current);
          if (hasUserSelectedChannelRef.current) return currentChannelAvailable ? current : requestChannels[0]?.platform || "";
          if (requestChannels.some((channel) => channel.platform === "bale")) return "bale";
          return currentChannelAvailable ? current : requestChannels[0]?.platform || "";
        });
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
      active = false;
      window.removeEventListener("vakilsite:service-selected", handleServiceSelection);
      window.removeEventListener("vakilsite:city-selected", handleCitySelection);
    };
  }, []);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return undefined;
    let tracked = false;
    const trackVisibleForm = () => {
      if (tracked) return;
      tracked = true;
      trackRequestFormViewed(getRequestOriginPage(window.location.search, window.location.pathname));
    };
    if (typeof IntersectionObserver !== "function") {
      trackVisibleForm();
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.35)) {
        trackVisibleForm();
        observer.disconnect();
      }
    }, { threshold: 0.35 });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!manualCopyMessage) return;
    const field = document.getElementById("request-manual-copy");
    field?.focus();
    field?.select();
  }, [manualCopyMessage]);

  function clearManualCopy() {
    setManualCopyMessage("");
    setManualCopyChannel(null);
    setManualCopyOriginPage("/");
  }

  function trackRequestHandoff(method, pagePath) {
    trackLeadContact(method, pagePath, "request_form");
    trackRequestPrepared(pagePath, method);
  }

  async function prepareRequest(event) {
    event.preventDefault();
    const now = Date.now();
    if (submissionLockRef.current || now - lastSubmissionAtRef.current < 1200) return;
    submissionLockRef.current = true;
    lastSubmissionAtRef.current = now;
    setIsPreparing(true);
    try {
      clearManualCopy();
      const timestamp = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date());
      const message = ["درخواست بررسی اولیه", "زمان تهیه درخواست (به وقت ایران): " + timestamp, "موضوع: " + topic, "شهر: " + (city.trim() || "اعلام نشده"), "شرح کوتاه: " + (details.trim() || "در انتظار توضیحات")].join("\n");
      const channel = channels.find((item) => item.platform === selectedChannel);
      const originPage = getRequestOriginPage(window.location.search, window.location.pathname);

      if (!channel) {
        if (copyTextSynchronously(message)) {
          setFeedback("متن کامل درخواست کپی شد؛ راه پیام‌رسان در حال حاضر در دسترس نیست.");
        } else {
          setManualCopyMessage(message);
          setManualCopyChannel(null);
          setFeedback("کپی خودکار در این مرورگر پشتیبانی نشد؛ متن کامل را از کادر پایین کپی کنید.");
        }
        return;
      }
      if (channel.platform === "whatsapp") {
        const destination = new URL(channel.url);
        destination.searchParams.set("text", message);
        window.open(destination.toString(), "_blank", "noopener,noreferrer");
        trackRequestHandoff(channel.platform, originPage);
        setFeedback("گفت‌وگوی واتساپ باز شد؛ متن را بازبینی و ارسال کنید.");
        return;
      }

      // Open a temporary tab during the user gesture, then await the clipboard write before navigating away.
      const messengerTab = window.open("about:blank", "_blank");
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(message);
          copied = true;
        } catch {}
      }
      if (!copied) copied = copyTextSynchronously(message);

      if (copied) {
        trackRequestHandoff(channel.platform, originPage);
        if (messengerTab) messengerTab.location.replace(channel.url);
        else window.location.assign(channel.url);
        setManualCopyMessage("");
        setManualCopyChannel(null);
        setFeedback("متن کامل شامل موضوع، شهر و شرح مسئله کپی شد؛ صفحه " + CHANNEL_LABELS[channel.platform] + " باز شد. متن را جای‌گذاری و ارسال کنید.");
        return;
      }

      messengerTab?.close();
      setManualCopyMessage(message);
      setManualCopyChannel(channel);
      setManualCopyOriginPage(originPage);
      setFeedback("کپی خودکار در این مرورگر ممکن نشد؛ متن کامل را از کادر پایین کپی کنید، سپس دکمه بازکردن پیام‌رسان را بزنید.");
    } catch {
      setFeedback("آماده‌سازی درخواست با مشکل مواجه شد؛ اطلاعات واردشده را نگه دارید و دوباره تلاش کنید.");
    } finally {
      submissionLockRef.current = false;
      setIsPreparing(false);
    }
  }

  function openMessengerAfterManualCopy() {
    if (!manualCopyChannel) return;
    window.open(manualCopyChannel.url, "_blank", "noopener,noreferrer");
    trackRequestHandoff(manualCopyChannel.platform, manualCopyOriginPage);
    setFeedback("صفحه " + CHANNEL_LABELS[manualCopyChannel.platform] + " باز شد؛ متن کپی‌شده را در گفت‌وگو جای‌گذاری و ارسال کنید.");
    setManualCopyMessage("");
    setManualCopyChannel(null);
  }

  const selected = channels.find((channel) => channel.platform === selectedChannel);
  const channelLabel = selected ? CHANNEL_LABELS[selected.platform] : "پیام‌رسان انتخابی";
  const channelActionLabel = selected?.platform === "whatsapp" ? "بازکردن واتساپ با متن آماده" : selected ? "کپی متن و بازکردن " + channelLabel : "انتخاب پیام‌رسان";
  return (
    <form ref={formRef} className="request-form" onSubmit={prepareRequest} aria-busy={isPreparing}>
      <div className="form-heading"><span>فرم درخواست اولیه</span><small>حدود ۱ دقیقه</small></div>
      <label htmlFor="request-topic">موضوع درخواست</label>
      <select id="request-topic" value={topic} onChange={(event) => { setTopic(event.target.value); clearManualCopy(); }} required>
        <option value="موضوع پرونده را انتخاب کنید" disabled>موضوع پرونده را انتخاب کنید</option>
        {!services.some((service) => service.title === topic) && topic !== "موضوع پرونده را انتخاب کنید" && <option value={topic}>{topic}</option>}
        {services.map((service) => <option key={service.n} value={service.title}>{service.title}</option>)}
        <option value="سایر موضوعات حقوقی">سایر موضوعات حقوقی</option>
      </select>
      <label htmlFor="request-city">شهر محل سکونت یا رسیدگی</label>
      <input id="request-city" value={city} onChange={(event) => { setCity(event.target.value); clearManualCopy(); }} placeholder="مثلاً آبادان، دزفول، اهواز..." autoComplete="address-level2" />
      <label htmlFor="request-details">شرح کوتاه مسئله <span className="optional">(اختیاری)</span></label>
      <textarea id="request-details" value={details} onChange={(event) => { setDetails(event.target.value); clearManualCopy(); }} rows="4" maxLength={1200} placeholder="در چند جمله بگویید چه اتفاقی افتاده و پرونده در چه مرحله‌ای است..." />
      {channels.length > 0 && (
        <fieldset className="request-channel-picker">
          <legend>روش ارسال درخواست را انتخاب کنید</legend>
          <div className="request-channel-options">
            {channels.map((channel) => (
              <label className={"request-channel-option" + (selectedChannel === channel.platform ? " is-selected" : "")} key={channel.platform}>
                <input type="radio" name="request-channel" value={channel.platform} checked={selectedChannel === channel.platform} onChange={() => { hasUserSelectedChannelRef.current = true; setSelectedChannel(channel.platform); clearManualCopy(); }} />
                <span className={"request-channel-mark request-channel-mark-" + channel.platform} aria-hidden="true"><ChannelIcon platform={channel.platform} /></span>
                <span className="request-channel-copy"><strong>{CHANNEL_LABELS[channel.platform] || channel.label}</strong><small>{CHANNEL_DESCRIPTIONS[channel.platform]}</small></span>
                <span className="request-channel-check" aria-hidden="true">✓</span>
              </label>
            ))}
          </div>
          <small className="request-channel-note">واتساپ متن را مستقیم آماده می‌کند؛ در بله و روبیکا متن کپی و لینک ثبت‌شده در پنل مدیریت باز می‌شود. متن را در گفت‌وگو جای‌گذاری کنید؛ ارسال نهایی با شماست.</small>
        </fieldset>
      )}
      <button className="btn btn-submit" type="submit" disabled={isPreparing}>{isPreparing ? "در حال آماده‌سازی درخواست..." : channelActionLabel} <span>←</span></button>
      {feedback && <p className="request-channel-feedback" role="status" aria-live="polite">{feedback}</p>}
      {manualCopyMessage && <div className="request-manual-copy" role="group" aria-label="کپی دستی متن درخواست">
        <label htmlFor="request-manual-copy">متن کامل درخواست برای کپی دستی</label>
        <textarea id="request-manual-copy" value={manualCopyMessage} readOnly rows={6} onFocus={(event) => event.currentTarget.select()} />
        <button className="btn btn-submit" type="button" onClick={() => { const field = document.getElementById("request-manual-copy"); field?.focus(); field?.select(); }}>انتخاب متن کامل</button>
        {manualCopyChannel && <button className="btn btn-submit" type="button" onClick={openMessengerAfterManualCopy}>متن را کپی کردم؛ بازکردن {CHANNEL_LABELS[manualCopyChannel.platform]}</button>}
      </div>}
      <small className="form-hint">هیچ پیامی خودکار ارسال نمی‌شود. اطلاعات محرمانه یا مدارک پرونده را در این فرم وارد نکنید.</small>
    </form>
  );
}
