import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPublicContactChannels, buildPublicDockContactItems, buildFallbackPublicContactChannels, mergePublicContactChannels, normalizeIranianWhatsAppNumber } from "../../src/lib/contact-channels.mjs";

test("normalizes the office phone number from admin settings for WhatsApp click-to-chat", () => {
  assert.equal(normalizeIranianWhatsAppNumber("0916 916 5902"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("+98 916 916 5902"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("۰۰۹۸۹۱۶۹۱۶۵۹۰۲"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("091234"), null);
  assert.equal(normalizeIranianWhatsAppNumber("06113334455"), null);
});

test("exposes only active admin-configured Bale and Rubika contact profiles", () => {
  const channels = buildPublicContactChannels({
    phone: "09169165902",
    links: [
      { platform: "rubika", link_type: "contact", is_active: true, label: "روبیکا", url: "https://rubika.ir/vakilahmadmousavi" },
      { platform: "bale", link_type: "contact", is_active: true, label: "بله", url: "https://ble.ir/vakilahmadmousavi" },
      { platform: "bale", link_type: "social", is_active: true, label: "کانال", url: "https://ble.ir/vakilahmadmousavi" },
      { platform: "rubika", link_type: "contact", is_active: false, label: "غیرفعال", url: "https://rubika.ir/disabled" },
    ],
  });
  assert.deepEqual(channels.map((channel) => channel.platform), ["phone", "whatsapp", "bale", "rubika"]);
  assert.equal(channels[0].url, "tel:+989169165902");
  assert.equal(channels[0].label, "تماس با دفتر: +98 916 916 5902");
  assert.equal(channels[1].url, "https://wa.me/989169165902");
  assert.equal(channels[2].url, "https://ble.ir/vakilahmadmousavi");
});

test("rejects profile URLs outside the official platform domains", () => {
  const channels = buildPublicContactChannels({
    links: [
      { platform: "bale", link_type: "contact", is_active: true, label: "bad", url: "https://ble.ir.evil.example/user" },
      { platform: "rubika", link_type: "contact", is_active: true, label: "bad", url: "javascript:alert(1)" },
      { platform: "rubika", link_type: "contact", is_active: true, label: "bad", url: "https://rubika.ir/join/private" },
    ],
  });
  assert.deepEqual(channels, []);
});


test("builds floating contact dock entries from admin-managed channels without duplicates", () => {
  const links = [
    { id: "bale-link", platform: "bale", link_type: "contact", label: "بله", url: "https://ble.ir/vakilahmadmousavi" },
    { id: "rubika-social", platform: "rubika", link_type: "social", label: "روبیکا کانال", url: "https://rubika.ir/vakilahmadmousavi" },
    { id: "email-link", platform: "email", link_type: "contact", label: "ایمیل", url: "mailto:office@example.test" },
  ];
  const channels = [
    { platform: "whatsapp", label: "واتساپ دفتر", url: "https://wa.me/989169165902" },
    { platform: "bale", label: "بله دفتر", url: "https://ble.ir/vakilahmadmousavi" },
  ];
  const items = buildPublicDockContactItems({ links, channels });
  assert.deepEqual(items.map((item) => item.platform), ["whatsapp", "bale", "email"]);
  assert.equal(items[0].url, "https://wa.me/989169165902");
  assert.equal(items[1].label, "بله دفتر");
});

test("keeps configured contact links when a matching channel is unavailable", () => {
  const items = buildPublicDockContactItems({
    links: [{ platform: "whatsapp", link_type: "contact", url: "https://wa.me/989169165902", label: "واتساپ" }],
    channels: [],
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].platform, "whatsapp");
});

test("includes the admin-managed office phone and WhatsApp number in the floating and footer contact list", () => {
  const channels = buildPublicContactChannels({ phone: "۰۹۱۶۹۱۶۵۹۰۲" });
  const items = buildPublicDockContactItems({ channels });
  assert.deepEqual(items.map((item) => item.platform), ["phone", "whatsapp"]);
  assert.equal(items[0].url, "tel:+989169165902");
  assert.equal(items[1].url, "https://wa.me/989169165902");
});

test("keeps multiple configured office phone numbers while deduplicating the primary number", () => {
  const channels = buildPublicContactChannels({ phone: "09169165902" });
  const items = buildPublicDockContactItems({
    channels,
    links: [
      { platform: "phone", link_type: "contact", url: "tel:09169165902", label: "شماره اصلی تکراری" },
      { platform: "phone", link_type: "contact", url: "tel:09388322230", label: "شماره دوم" },
    ],
  });
  assert.deepEqual(items.filter((item) => item.platform === "phone").map((item) => item.url), [
    "tel:+989169165902",
    "tel:+989388322230",
  ]);
});



test("provides immediate fallback phone and WhatsApp links before public settings load", () => {
  const channels = buildFallbackPublicContactChannels();
  assert.deepEqual(channels.map((item) => item.platform), ["phone", "phone", "whatsapp"]);
  assert.equal(channels[0].url, "tel:+989169165902");
  assert.equal(channels[1].url, "tel:+989388322230");
  assert.equal(channels[2].url, "https://wa.me/989169165902");
});

test("includes official Bale and Rubika links in the immediate fallback when requested", () => {
  const channels = buildFallbackPublicContactChannels({ includeMessengers: true });
  assert.deepEqual(channels.map((item) => item.platform), ["phone", "phone", "whatsapp", "bale", "rubika"]);
  assert.equal(channels[3].url, "https://ble.ir/vakilahmadmousavi");
  assert.equal(channels[4].url, "https://rubika.ir/vakilahmadmousavi");
});

test("prefers admin-managed phone and messenger settings over fallback links", () => {
  const configured = buildPublicContactChannels({
    phone: "09388322230",
    links: [{ platform: "bale", link_type: "contact", is_active: true, label: "بله دفتر", url: "https://ble.ir/vakilahmadmousavi" }],
  });
  const merged = mergePublicContactChannels(configured);
  assert.deepEqual(merged.map((item) => item.platform), ["phone", "whatsapp", "bale"]);
  assert.equal(merged[0].url, "tel:+989388322230");
  assert.equal(merged[1].url, "https://wa.me/989388322230");
  assert.equal(merged[2].url, "https://ble.ir/vakilahmadmousavi");
});

test("does not show stale fallback numbers when the admin phone is stored as a contact link", () => {
  const merged = mergePublicContactChannels([], [
    { platform: "phone", link_type: "contact", url: "tel:09388322230", label: "تماس دفتر" },
  ]);
  assert.deepEqual(merged, []);
  const items = buildPublicDockContactItems({
    links: [{ platform: "phone", link_type: "contact", url: "tel:09388322230", label: "تماس دفتر" }],
    channels: merged,
  });
  assert.deepEqual(items.map((item) => item.url), ["tel:+989388322230"]);
});

test("normalizes raw Persian and Latin phone numbers entered in the admin contact manager", async () => {
  const { normalizeIranianPhoneLink } = await import("../../src/lib/contact-channels.mjs");
  assert.equal(normalizeIranianPhoneLink("09169165902"), "tel:+989169165902");
  assert.equal(normalizeIranianPhoneLink("۰۹۱۶۹۱۶۵۹۰۲"), "tel:+989169165902");
  assert.equal(normalizeIranianPhoneLink("+98 916 916 5902"), "tel:+989169165902");
  assert.equal(normalizeIranianPhoneLink("tel:+989169165902"), "tel:+989169165902");
  assert.equal(normalizeIranianPhoneLink("09123"), null);
});


test("hides the office phone option only inside the initial request form", () => {
  const requestForm = readFileSync(new URL("../../src/components/RequestForm.jsx", import.meta.url), "utf8");
  assert.ok(requestForm.includes("buildFallbackPublicContactChannels"));
  assert.ok(requestForm.includes("mergePublicContactChannels(data.channels, data.links)"));
  assert.ok(requestForm.includes('data.channels.filter((channel) => channel?.platform !== "phone")') === false);
  assert.ok(requestForm.includes("setChannels(requestChannels)"));
  assert.ok(requestForm.includes("buildFallbackPublicContactChannels().filter((channel) => channel.platform !== \"phone\")"));
  assert.ok(requestForm.includes('const [selectedChannel, setSelectedChannel] = useState("whatsapp")'));
  assert.ok(requestForm.includes("const hasUserSelectedChannelRef = useRef(false)"));
  assert.ok(requestForm.includes('if (requestChannels.some((channel) => channel.platform === "bale")) return "bale";'));
  assert.ok(requestForm.includes("hasUserSelectedChannelRef.current = true"));
  assert.ok(requestForm.includes('channel.platform === "whatsapp"'));
});
