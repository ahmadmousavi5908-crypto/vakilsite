import { cache } from "react";
import OfficeLocationPublic from "./OfficeLocationPublic";
import JsonLd from "./JsonLd";
import {
  buildLegalServiceSchema,
  normalizePublicOfficeName,
} from "../lib/seo/structured-content-schema.mjs";
import { getSiteUrl } from "../lib/site-url.mjs";
import { getOfficeLocationForStructuredData } from "../lib/public-office-location";
import {
  formatIranianPhoneLabel,
  PUBLIC_OFFICE_PHONE_FALLBACKS,
} from "../lib/public-phone-label.mjs";

const getCachedOfficeLocation = cache(getOfficeLocationForStructuredData);

function getOfficePhoneLabels(location) {
  return [...new Set(
    [location?.phone, ...PUBLIC_OFFICE_PHONE_FALLBACKS]
      .map(formatIranianPhoneLabel)
      .filter(Boolean),
  )];
}

export async function HomepageOfficeDetails() {
  const officeLocation = await getCachedOfficeLocation();
  const normalizedLocation = officeLocation
    ? {
        ...officeLocation,
        office_name: normalizePublicOfficeName(officeLocation.office_name),
      }
    : null;
  const siteUrl = getSiteUrl();
  const officeSchema = buildLegalServiceSchema(
    siteUrl,
    normalizedLocation
      ? {
          ...normalizedLocation,
          phone: getOfficePhoneLabels(normalizedLocation)[0] || null,
        }
      : null,
  );

  const displayLocation = normalizedLocation
    ? {
        office_name: normalizedLocation.office_name,
        city: normalizedLocation.city,
        province: normalizedLocation.province,
        is_location_public: normalizedLocation.is_location_public,
      }
    : {
        office_name: "دفتر وکالت سید احمد موسوی",
        city: "اهواز",
        province: "خوزستان",
      };

  return (
    <>
      {officeSchema && <JsonLd data={officeSchema} />}
      <OfficeLocationPublic initialLocation={displayLocation} />
    </>
  );
}
