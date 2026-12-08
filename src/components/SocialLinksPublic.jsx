"use client";

import { useEffect, useRef, useState } from "react";
import { formatIranianPhoneLabel } from "../lib/public-phone-label.mjs";
import { buildPublicDockContactItems, buildFallbackPublicContactChannels, mergePublicContactChannels } from "../lib/contact-channels.mjs";
import { loadPublicSocialLinks } from "../lib/public-social-links-client.mjs";

const marks = {
  phone: "☎", whatsapp: "◉", instagram: "◎",
  eitaa: "ا", soroush: "س", telegram: "➤", linkedin: "in", youtube: "▶",
  aparat: "▶", email: "✉", website: "↗", other: "＋",
};

function PlatformIcon({ platform }) {
  const common = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (platform === "rubika") return <svg {...common}><path d="M12 2.75 20 7.35v9.3L12 21.25 4 16.65v-9.3L12 2.75Z" /><path d="m4 7.35 8 4.65 8-4.65M12 12v9.25M8 5.05l8 4.6" /></svg>;
  if (platform === "bale") return <svg {...common}><path d="M20 11a8 8 0 0 1-8 8H5l1.2-3.1A8 8 0 1 1 20 11Z" /><text x="12" y="15.7" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor" stroke="none">ب</text></svg>;
  return <span>{marks[platform] || marks.other}</span>;
}

function getLinkLabel(item) {
  if (item.platform === "email") return "ایمیل دفتر";
  if (item.platform === "phone") return formatIranianPhoneLabel(item.url) || item.label;
  return item.label;
}

function LinkCard({ item, compact = false }) {
  const external = /^https:\/\//i.test(item.url);
  return (
    <a className={"social-link-card" + (compact ? " footer-channel-link" : "")} href={item.url}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}>
      <span className={"social-link-mark social-mark-" + (item.platform || "other")} aria-hidden="true">
        <PlatformIcon platform={item.platform} />
      </span>
      <span className="social-link-label">{item.platform === "phone" || compact ? getLinkLabel(item) : item.label}</span>
      <span className="social-link-arrow" aria-hidden="true">↗</span>
    </a>
  );
}

export default function SocialLinksPublic({ compact = false }) {
  const [links, setLinks] = useState([]);
  const [channels, setChannels] = useState(buildFallbackPublicContactChannels);\n  const rootRef = useRef(null);

  useEffect(() => {
    let active = true;
    const root = rootRef.current;
    if (!root) return () => { active = false; };

    const load = () => {
      loadPublicSocialLinks()
        .then((result) => {
          if (active) {
            setLinks(Array.isArray(result.links) ? result.links : []);
            setChannels(mergePublicContactChannels(result.channels, result.links));
          }
        })
        .catch(() => {
          if (active) {
            setLinks([]);
            setChannels(buildFallbackPublicContactChannels());
          }
        });
    };

    if (typeof IntersectionObserver === "undefined") {
      load();
      return () => { active = false; };
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "300px 0px" });
    observer.observe(root);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);

  const completeContacts = buildPublicDockContactItems({ links, channels });
  const socials = links.filter((item) => item.link_type === "social");

  if (compact) {
    return (
      <div ref={rootRef} className="footer-channel-groups" aria-label="راه‌های ارتباطی و شبکه‌های اجتماعی">
        <div className="footer-channel-list">
          {completeContacts.map((item, index) => (
            <LinkCard key={item.id || item.platform + index} item={item} compact />
          ))}
        </div>
        {socials.length > 0 && (
          <div className="footer-social-list" aria-label="شبکه‌های اجتماعی">
            {socials.map((item) => (
              <LinkCard key={item.id || item.platform + item.url} item={item} compact />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="social-hub" aria-label="راه‌های ارتباط و شبکه‌های اجتماعی">
      <section className="social-hub-group" aria-labelledby="contact-channels-title">
        <div className="social-hub-heading">
          <span className="social-hub-symbol">✆</span>
          <div><h3 id="contact-channels-title">ارتباط با دفتر</h3><p>برای تماس یا ارسال درخواست اولیه</p></div>
        </div>
        <div className="social-link-grid">
          {completeContacts.map((item, index) => (
            <LinkCard key={item.id || item.platform + index} item={item} />
          ))}
        </div>
      </section>
      {socials.length > 0 && (
        <section className="social-hub-group social-follow-group" aria-labelledby="social-follow-title">
          <div className="social-hub-heading">
            <span className="social-hub-symbol">◎</span>
            <div><h3 id="social-follow-title">ما را دنبال کنید</h3><p>مطالب و اطلاع‌رسانی‌های حقوقی در شبکه‌های اجتماعی</p></div>
          </div>
          <div className="social-link-grid">
            {socials.map((item) => <LinkCard key={item.id || item.platform + item.url} item={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
