import assert from "node:assert/strict";
import test from "node:test";

import { buildAttorneyProfileSchema } from "../../src/lib/seo/attorney-profile-schema.mjs";
import { ATTORNEY_VERIFIED_PROFILE_URLS, buildLegalServiceSchema } from "../../src/lib/seo/structured-content-schema.mjs";

test("builds a ProfilePage linked to the canonical attorney entity and portrait", () => {
  const schema = buildAttorneyProfileSchema("https://vakilahmadmousavi.ir/");

  assert.equal(schema["@context"], "https://schema.org");
  assert.equal(schema["@type"], "ProfilePage");
  assert.equal(schema.url, "https://vakilahmadmousavi.ir/about");
  assert.equal(schema.primaryImageOfPage["@type"], "ImageObject");
  assert.equal(schema.primaryImageOfPage.url, "https://vakilahmadmousavi.ir/images/lawyer.jpg");
  assert.equal(schema.mainEntity["@type"], "Person");
  assert.equal(schema.mainEntity["@id"], "https://vakilahmadmousavi.ir/#attorney");
  assert.equal(schema.mainEntity.name, "سید احمد موسوی");
  assert.equal(schema.mainEntity.disambiguatingDescription, "وکیل پایه یک دادگستری در اهواز با شماره پروانه ۷۴۵۱۶، عضو مرکز وکلای قوه قضائیه و دارای کارشناسی ارشد حقوق جزا.");
  assert.equal(schema.mainEntity.url, "https://vakilahmadmousavi.ir/about");
  assert.deepEqual(schema.mainEntity.sameAs, [
    "https://www.instagram.com/vakilahmadmousavi/",
    "https://amagestate.com/account/01KE3WMK1252K2M1YX81AN5VDP/",
  ]);
  assert.deepEqual(schema.mainEntity.identifier, {
    "@type": "PropertyValue",
    propertyID: "شماره پروانه وکالت صادره از مرکز وکلای قوه قضائیه",
    value: "74516",
  });
  assert.deepEqual(schema.mainEntity.memberOf, {
    "@type": "Organization",
    name: "مرکز وکلای قوه قضائیه",
    url: "https://www.23055.ir/",
  });
  assert.deepEqual(schema.mainEntity.knowsAbout, ["حقوق جزا", "حقوق کیفری", "دعاوی کیفری"]);
  assert.equal(
    schema.mainEntity.description,
    "وکیل پایه یک دادگستری و عضو مرکز وکلای قوه قضائیه؛ دارای کارشناسی ارشد حقوق جزا و فعالیت تخصصی در حوزه حقوق کیفری. محل فعالیت دفتر در اهواز، استان خوزستان.",
  );
  assert.equal(schema.mainEntity.image, "https://vakilahmadmousavi.ir/images/lawyer.jpg");
});

test("returns null when the site URL is missing or invalid", () => {
  assert.equal(buildAttorneyProfileSchema(""), null);
  assert.equal(buildAttorneyProfileSchema(null), null);
  assert.equal(buildAttorneyProfileSchema("not-a-url"), null);
});


test("uses the same verified profiles on the public LegalService entity", () => {
  const schema = buildLegalServiceSchema("https://vakilahmadmousavi.ir/", {
    is_location_public: true,
    office_name: "وکیل سیداحمدموسوی",
    city: "اهواز",
    province: "خوزستان",
    phone: "09169165902",
  });

  assert.deepEqual(schema.sameAs, [...ATTORNEY_VERIFIED_PROFILE_URLS]);
});
