import test from "node:test";
import assert from "node:assert/strict";
import { buildPublicContactChannels, normalizeIranianMobileNumber, normalizeIranianWhatsAppNumber } from "../../src/lib/contact-channels.mjs";

test("normalizes the office phone number from admin settings for WhatsApp click-to-chat", () => {
  assert.equal(normalizeIranianWhatsAppNumber("0916 916 5902"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("+98 916 916 5902"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("۰۰۹۸۹۱۶۹۱۶۵۹۰۲"), "989169165902");
  assert.equal(normalizeIranianWhatsAppNumber("091234"), null);
  assert.equal(normalizeIranianWhatsAppNumber("06113334455"), null);
  assert.equal(normalizeIranianMobileNumber("0916 916 5902"), "09169165902");
  assert.equal(normalizeIranianMobileNumber("+98 916 916 5902"), "09169165902");
  assert.equal(normalizeIranianMobileNumber("۰۹۱۶۹۱۶۵۹۰۲"), "09169165902");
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
  assert.deepEqual(channels.map((channel) => channel.platform), ["whatsapp", "bale", "rubika"]);
  assert.equal(channels[0].url, "https://wa.me/989169165902");
  assert.equal(channels[1].url, "https://ble.ir/vakilahmadmousavi");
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
