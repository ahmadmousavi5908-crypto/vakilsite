import { formatIranianPhoneLabel, PUBLIC_OFFICE_PHONE_FALLBACKS } from "./public-phone-label.mjs";

const DIGIT_MAP = Object.freeze({ "۰":"0", "۱":"1", "۲":"2", "۳":"3", "۴":"4", "۵":"5", "۶":"6", "۷":"7", "۸":"8", "۹":"9", "٠":"0", "١":"1", "٢":"2", "٣":"3", "٤":"4", "٥":"5", "٦":"6", "٧":"7", "٨":"8", "٩":"9" });

export function normalizeIranianWhatsAppNumber(value) {
  let digits = String(value ?? "").replace(/[۰-۹٠-٩]/g, (digit) => DIGIT_MAP[digit]).replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "98" + digits.slice(1);
  if (/^9\d{9}$/.test(digits)) digits = "98" + digits;
  return /^989\d{9}$/.test(digits) ? digits : null;
}

export function normalizeIranianPhoneLink(value) {
  let digits = String(value ?? "").replace(/[۰-۹٠-٩]/g, (digit) => DIGIT_MAP[digit]).replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "98" + digits.slice(1);
  if (/^9\d{8,9}$/.test(digits)) digits = "98" + digits;
  return /^98[1-9]\d{8,9}$/.test(digits) ? "tel:+" + digits : null;
}

function formatIranianPhoneLinkLabel(url) {
  const digits = String(url || "").replace(/\D/g, "");
  if (!digits.startsWith("98")) return "تماس با دفتر";
  const national = digits.slice(2);
  if (national.length === 10) return "+98 " + national.slice(0, 3) + " " + national.slice(3, 6) + " " + national.slice(6);
  if (national.length === 9) return "+98 " + national.slice(0, 2) + " " + national.slice(2, 5) + " " + national.slice(5);
  return "+98 " + national;
}

function safeProfileUrl(platform, value) {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    const url = new URL(value);
    const host = platform === "bale" ? "ble.ir" : "rubika.ir";
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== host || url.username || url.password || url.search || url.hash || !/^\/[A-Za-z0-9._-]{3,64}\/?$/.test(url.pathname)) return null;
    return url.toString();
  } catch { return null; }
}

export function buildFallbackPublicContactChannels({ includeMessengers = false } = {}) {
  const phones = PUBLIC_OFFICE_PHONE_FALLBACKS
    .map((phone, index) => {
      const url = normalizeIranianPhoneLink(phone);
      if (!url) return null;
      const label = formatIranianPhoneLabel(phone);
      return {
        platform: "phone",
        label: (index === 0 ? "تماس با دفتر: " : "شماره تماس دوم: ") + (label || "تماس با دفتر"),
        url,
      };
    })
    .filter(Boolean);
  const whatsappNumber = normalizeIranianWhatsAppNumber(PUBLIC_OFFICE_PHONE_FALLBACKS[0]);
  if (whatsappNumber) {
    phones.push({ platform: "whatsapp", label: "واتساپ دفتر", url: "https://wa.me/" + whatsappNumber });
  }

  if (includeMessengers) {
    const baleUrl = safeProfileUrl("bale", "https://ble.ir/vakilahmadmousavi");
    const rubikaUrl = safeProfileUrl("rubika", "https://rubika.ir/vakilahmadmousavi");
    if (baleUrl) phones.push({ platform: "bale", label: "پیام‌رسان بله", url: baleUrl });
    if (rubikaUrl) phones.push({ platform: "rubika", label: "پیام‌رسان روبیکا", url: rubikaUrl });
  }

  return phones;
}

export function mergePublicContactChannels(channels = [], links = []) {
  const current = Array.isArray(channels) ? channels : [];
  const managedLinks = Array.isArray(links) ? links : [];
  const currentPlatforms = new Set(current.map((item) => item?.platform).filter(Boolean));
  const hasManagedPhone = currentPlatforms.has("phone") || managedLinks.some((item) =>
    item?.platform === "phone"
    && item?.link_type !== "social"
    && normalizeIranianPhoneLink(item?.url),
  );
  const fallbacks = buildFallbackPublicContactChannels()
    .filter((item) => {
      if (item.platform === "phone" || item.platform === "whatsapp") {
        return !hasManagedPhone && !currentPlatforms.has(item.platform);
      }
      return !currentPlatforms.has(item.platform);
    });
  return [...current, ...fallbacks];
}

export function buildPublicContactChannels({ phone, links = [] } = {}) {
  const channels = [];
  const phoneUrl = normalizeIranianPhoneLink(phone);
  if (phoneUrl) channels.push({ platform: "phone", label: "تماس با دفتر: " + formatIranianPhoneLinkLabel(phoneUrl), url: phoneUrl });
  const number = normalizeIranianWhatsAppNumber(phone);
  if (number) channels.push({ platform: "whatsapp", label: "واتساپ دفتر", url: "https://wa.me/" + number });
  for (const platform of ["bale", "rubika"]) {
    const item = links.find((entry) => entry && entry.platform === platform && entry.link_type === "contact" && entry.is_active !== false);
    const url = item ? safeProfileUrl(platform, item.url) : null;
    if (url) channels.push({ platform, label: typeof item.label === "string" && item.label.trim() ? item.label.trim().slice(0, 60) : platform === "bale" ? "پیام‌رسان بله" : "پیام‌رسان روبیکا", url });
  }
  return channels;
}


export function buildPublicDockContactItems({ links = [], channels = [] } = {}) {
  const managedChannels = channels
    .filter((channel) => channel && typeof channel.platform === "string" && typeof channel.url === "string"
      && (channel.url.startsWith("https://") || (channel.platform === "phone" && normalizeIranianPhoneLink(channel.url) === channel.url)))
    .map((channel) => ({
      id: "office-" + channel.platform + "-" + channel.url,
      platform: channel.platform,
      label: typeof channel.label === "string" && channel.label.trim() ? channel.label.trim() : channel.platform,
      url: channel.url,
      link_type: "contact",
    }));
  const managedPlatforms = new Set(managedChannels.map((channel) => channel.platform).filter((platform) => platform !== "phone"));
  const managedUrls = new Set(managedChannels.map((channel) => channel.url));
  const additionalContacts = links.flatMap((item) => {
    if (!item || item.link_type === "social" || !item.url) return [];
    if (item.platform === "phone") {
      const url = normalizeIranianPhoneLink(item.url);
      return url && !managedUrls.has(url) ? [{ ...item, url }] : [];
    }
    return managedPlatforms.has(item.platform) ? [] : [item];
  });
  return [...managedChannels, ...additionalContacts];
}
