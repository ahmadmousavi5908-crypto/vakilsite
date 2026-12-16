"use client";

import { useEffect, useState } from "react";
import { buildFallbackPublicContactChannels } from "../lib/contact-channels.mjs";
import { loadPublicSocialLinks } from "../lib/public-social-links-client.mjs";
import { formatIranianPhoneLabel } from "../lib/public-phone-label.mjs";

function getFallbackPhoneChannels() {
  return buildFallbackPublicContactChannels().filter((channel) => channel.platform === "phone");
}

function mergePhoneChannels(remoteChannels) {
  const remotePhones = Array.isArray(remoteChannels)
    ? remoteChannels.filter((channel) =>
        channel?.platform === "phone"
        && typeof channel.url === "string"
        && channel.url.startsWith("tel:"),
      )
    : [];
  const seen = new Set();
  return [...remotePhones, ...getFallbackPhoneChannels()].filter((channel) => {
    if (!channel?.url || seen.has(channel.url)) return false;
    seen.add(channel.url);
    return true;
  });
}

export default function HomepageOfficePhoneLinks({ variant = "contact" }) {
  const [phoneChannels, setPhoneChannels] = useState(() => getFallbackPhoneChannels());

  useEffect(() => {
    let active = true;

    loadPublicSocialLinks()
      .then((result) => {
        if (active) setPhoneChannels(mergePhoneChannels(result.channels));
      })
      .catch(() => {
        // Keep the already-rendered public fallback phone links available.
      });

    return () => {
      active = false;
    };
  }, []);

  if (variant === "hero") {
    const firstPhone = phoneChannels[0];
    return (
      <a className="text-link" href={firstPhone?.url || "tel:+989169165902"}>
        تماس مستقیم با دفتر <span>←</span>
      </a>
    );
  }

  return (
    <div className="contact-assurance contact-phone-links">
      {phoneChannels.map((channel, index) => {
        const label = formatIranianPhoneLabel(channel.url) || channel.label;
        return (
          <a className="contact-phone-link" href={channel.url} key={channel.url}>
            {index === 0 ? "تماس مستقیم با دفتر: " : "شماره تماس دوم: "}
            <b dir="ltr">{label}</b>
          </a>
        );
      })}
    </div>
  );
}
