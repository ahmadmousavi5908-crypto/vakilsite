import { KHUZESTAN_SERVICE_AREAS } from "../../data/khuzestan-service-areas.js";

export const ATTORNEY_OFFICIAL_SOCIAL_PROFILE_URL = "https://www.instagram.com/vakilahmadmousavi/";
export const ATTORNEY_OFFICIAL_SOCIAL_PROFILE_URLS = Object.freeze([
  ATTORNEY_OFFICIAL_SOCIAL_PROFILE_URL,
  "https://ble.ir/vakilahmadmousavi",
]);

function getOrigin(siteUrl) {
  if (typeof siteUrl !== "string" || !siteUrl.trim()) return null;
  try {
    const url = new URL(siteUrl);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

function normalizePublicTelephone(value) {
  if (typeof value !== "string") return null;

  const compact = value.trim().replace(/[\s().-]/g, "");
  if (!/^\+?[0-9]+$/.test(compact)) return null;

  let international;
  if (compact.startsWith("+")) international = compact;
  else if (compact.startsWith("00")) international = "+" + compact.slice(2);
  else if (compact.startsWith("0")) international = "+98" + compact.slice(1);
  else if (compact.startsWith("98")) international = "+" + compact;
  else return null;

  const iranianMobile = /^\+98(9\d{9})$/.exec(international);
  if (!iranianMobile) return international;

  const nationalNumber = iranianMobile[1];
  return (
    "+98 " +
    nationalNumber.slice(0, 3) +
    " " +
    nationalNumber.slice(3, 6) +
    " " +
    nationalNumber.slice(6)
  );
}

export function normalizePublicOfficeName(value) {
  if (typeof value !== "string" || !value.trim()) return "خدمات حقوقی سید احمد موسوی";
  const normalized = value.trim().replace(/\s+/g, " ");
  const compact = normalized.replace(/[\s\u200c\u200e\u200f]/g, "");
  return compact === "وکیلسیداحمدموسوی" ? "وکیل سید احمد موسوی" : normalized;
}

function buildKhuzestanAreaServed() {
  return [
    ...KHUZESTAN_SERVICE_AREAS.map((name) => ({ "@type": "Place", name })),
    { "@type": "AdministrativeArea", name: "استان خوزستان" },
  ];
}

export function buildItemListSchema(pageUrl, { id, name, items } = {}) {
  if (
    typeof pageUrl !== "string"
    || typeof id !== "string"
    || !/^[a-z0-9-]{1,80}$/.test(id)
    || typeof name !== "string"
    || !name.trim()
    || !Array.isArray(items)
  ) return null;

  let url;
  try {
    url = new URL(pageUrl);
    if (url.protocol !== "https:") return null;
  } catch {
    return null;
  }

  const itemListElement = items
    .map((entry) => {
      if (!entry || typeof entry.name !== "string" || !entry.name.trim()) return null;

      const item = {
        "@type": entry.type === "Place" || entry.type === "Service" ? entry.type : "Thing",
        name: entry.name.trim(),
      };

      if (typeof entry.description === "string" && entry.description.trim()) {
        item.description = entry.description.trim();
      }

      if (typeof entry.url === "string" && entry.url.trim()) {
        try {
          const itemUrl = new URL(entry.url, url.origin);
          if (itemUrl.protocol !== "https:" || itemUrl.origin !== url.origin) return null;
          item.url = itemUrl.href;
        } catch {
          return null;
        }
      }

      return item;
    })
    .filter(Boolean)
    .map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item,
    }));

  if (itemListElement.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": url.href.replace(/#.*$/, "") + "#" + id,
    name: name.trim(),
    url: url.href.replace(/#.*$/, ""),
    inLanguage: "fa-IR",
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: itemListElement.length,
    itemListElement,
  };
}

export function buildLegalServiceSchema(siteUrl, officeLocation) {
  const origin = getOrigin(siteUrl);
  if (!origin || !officeLocation || officeLocation.is_location_public !== true) return null;

  const city = typeof officeLocation.city === "string" ? officeLocation.city.trim() : "";
  const region = typeof officeLocation.province === "string" ? officeLocation.province.trim() : "";
  if (!city || !region) return null;

  const telephone = normalizePublicTelephone(officeLocation.phone);

  return {
    "@context": "https://schema.org",
    "@type": ["LegalService", "LocalBusiness"],
    "@id": origin + "/#legal-service-office",
    name: normalizePublicOfficeName(officeLocation.office_name),
    url: origin,
    sameAs: ATTORNEY_OFFICIAL_SOCIAL_PROFILE_URLS,
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      addressRegion: region,
      addressCountry: "IR",
    },
    ...(telephone ? { telephone } : {}),
    areaServed: buildKhuzestanAreaServed(),
    founder: { "@id": origin + "/#attorney" },
    inLanguage: "fa-IR",
  };
}

export function buildPracticeAreaServiceSchema(siteUrl, area) {
  const origin = getOrigin(siteUrl);
  if (
    !origin ||
    !area ||
    typeof area.slug !== "string" ||
    typeof area.title !== "string" ||
    typeof area.description !== "string"
  ) return null;

  const url = new URL("/services/" + encodeURIComponent(area.slug), origin).href;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": url + "#service",
    name: area.title + " در اهواز و خوزستان",
    serviceType: area.title,
    description: area.description,
    url,
    inLanguage: "fa-IR",
    provider: { "@id": origin + "/#attorney" },
    areaServed: buildKhuzestanAreaServed(),
  };
}

export function buildKhuzestanRegionalServiceSchema(siteUrl) {
  const origin = getOrigin(siteUrl);
  if (!origin) return null;

  const url = new URL("/locations/khuzestan", origin).href;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": url + "#regional-legal-services",
    name: "خدمات حقوقی در اهواز و خوزستان",
    serviceType: "خدمات حقوقی",
    description: "بررسی اولیه درخواست‌های حقوقی از شهرهای خوزستان؛ دفتر فعالیت در اهواز مستقر است و امکان پذیرش و شیوه ارائه خدمت پس از بررسی موضوع و مرجع رسیدگی مشخص می‌شود.",
    url,
    inLanguage: "fa-IR",
    provider: { "@id": origin + "/#attorney" },
    areaServed: buildKhuzestanAreaServed(),
  };
}

export function buildFaqPageSchema(pageUrl, faqs) {
  if (typeof pageUrl !== "string" || !Array.isArray(faqs)) return null;

  let url;
  try {
    url = new URL(pageUrl);
    if (url.protocol !== "https:") return null;
  } catch {
    return null;
  }

  const mainEntity = faqs
    .map((faq) => {
      const name = Array.isArray(faq) ? faq[0] : faq?.question;
      const text = Array.isArray(faq) ? faq[1] : faq?.answer;
      if (typeof name !== "string" || !name.trim() || typeof text !== "string" || !text.trim()) {
        return null;
      }
      return {
        "@type": "Question",
        name: name.trim(),
        acceptedAnswer: {
          "@type": "Answer",
          text: text.trim(),
        },
      };
    })
    .filter(Boolean);

  if (mainEntity.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": url.href.replace(/#.*$/, "") + "#faq",
    url: url.href.replace(/#.*$/, ""),
    inLanguage: "fa-IR",
    mainEntity,
  };
}

export function buildSchemaGraph(...entities) {
  const graph = entities.flatMap((entity) => {
    if (!entity || typeof entity !== "object") return [];
    const nodes = Array.isArray(entity["@graph"]) ? entity["@graph"] : [entity];
    return nodes
      .filter((node) => node && typeof node === "object")
      .map((node) => {
        const normalized = { ...node };
        delete normalized["@context"];
        delete normalized["@graph"];
        return normalized;
      })
      .filter((node) => Object.keys(node).length > 0);
  });

  return graph.length
    ? { "@context": "https://schema.org", "@graph": graph }
    : null;
}
