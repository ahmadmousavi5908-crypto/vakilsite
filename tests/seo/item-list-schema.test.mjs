import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { AHVAZ_NEIGHBORHOODS, KHUZESTAN_SERVICE_AREAS } from "../../src/data/khuzestan-service-areas.js";
import { practiceAreas } from "../../src/data/practice-areas.js";
import { buildItemListSchema } from "../../src/lib/seo/structured-content-schema.mjs";

const siteUrl = "https://vakilahmadmousavi.ir";

test("builds a stable Persian ItemList with same-origin service URLs and ordered positions", () => {
  const schema = buildItemListSchema(siteUrl + "/services", {
    id: "practice-areas",
    name: "حوزه‌های خدمات حقوقی",
    items: practiceAreas.map((area) => ({
      type: "Service",
      name: area.title,
      description: area.description,
      url: "/services/" + area.slug,
    })),
  });

  assert.equal(schema["@type"], "ItemList");
  assert.equal(schema["@id"], siteUrl + "/services#practice-areas");
  assert.equal(schema.url, siteUrl + "/services");
  assert.equal(schema.inLanguage, "fa-IR");
  assert.equal(schema.numberOfItems, practiceAreas.length);
  assert.deepEqual(schema.itemListElement.map((entry) => entry.position), practiceAreas.map((_, index) => index + 1));
  assert.deepEqual(schema.itemListElement.map((entry) => entry.item.name), practiceAreas.map((area) => area.title));
  assert.ok(schema.itemListElement.every((entry) => entry.item["@type"] === "Service"));
  assert.ok(schema.itemListElement.every((entry) => entry.item.url.startsWith(siteUrl + "/services/")));
});

test("describes Khuzestan cities and Ahvaz neighborhoods as places without inventing addresses", () => {
  const cities = buildItemListSchema(siteUrl + "/locations/khuzestan", {
    id: "khuzestan-cities",
    name: "شهرها و شهرستان‌های خوزستان",
    items: KHUZESTAN_SERVICE_AREAS.map((name) => ({ type: "Place", name })),
  });
  const neighborhoods = buildItemListSchema(siteUrl + "/locations/khuzestan", {
    id: "ahvaz-neighborhoods",
    name: "محدوده‌های شهری اهواز",
    items: AHVAZ_NEIGHBORHOODS.map((name) => ({ type: "Place", name })),
  });

  assert.equal(cities.numberOfItems, KHUZESTAN_SERVICE_AREAS.length);
  assert.deepEqual(cities.itemListElement.map((entry) => entry.item.name), KHUZESTAN_SERVICE_AREAS);
  assert.equal(neighborhoods.numberOfItems, AHVAZ_NEIGHBORHOODS.length);
  assert.deepEqual(neighborhoods.itemListElement.map((entry) => entry.item.name), AHVAZ_NEIGHBORHOODS);
  for (const entry of [...cities.itemListElement, ...neighborhoods.itemListElement]) {
    assert.equal(entry.item["@type"], "Place");
    assert.equal("address" in entry.item, false);
    assert.equal("geo" in entry.item, false);
    assert.equal("url" in entry.item, false);
  }
});

test("rejects unsafe URLs, invalid page URLs, and empty lists", () => {
  assert.equal(buildItemListSchema("http://vakilahmadmousavi.ir/services", { id: "x", name: "x", items: [{ name: "x" }] }), null);
  assert.equal(buildItemListSchema(siteUrl + "/services", { id: "../unsafe", name: "x", items: [{ name: "x" }] }), null);
  assert.equal(buildItemListSchema(siteUrl + "/services", { id: "empty", name: "x", items: [] }), null);

  const schema = buildItemListSchema(siteUrl + "/services", {
    id: "safe-items",
    name: "فهرست",
    items: [
      { name: "مورد معتبر", url: "/services/property-law" },
      { name: "پیوند خارجی", url: "https://example.com/unsafe" },
      { name: "نامعتبر", name: " " },
      null,
    ],
  });
  assert.equal(schema.numberOfItems, 1);
  assert.equal(schema.itemListElement[0].position, 1);
  assert.equal(schema.itemListElement[0].item.url, siteUrl + "/services/property-law");
});

test("renders ItemList JSON-LD on the service and Khuzestan directory pages", () => {
  const servicesPage = readFileSync(new URL("../../src/app/services/page.js", import.meta.url), "utf8");
  const khuzestanPage = readFileSync(new URL("../../src/app/locations/khuzestan/page.js", import.meta.url), "utf8");

  assert.match(servicesPage, /buildItemListSchema\(siteUrl \+ "\/services"/);
  assert.match(servicesPage, /id: "practice-areas"/);
  assert.match(servicesPage, /items: practiceAreas\.map/);
  assert.match(servicesPage, /buildSchemaGraph\(structuredBreadcrumb, structuredPracticeAreas\)/);
  assert.match(khuzestanPage, /id: "khuzestan-cities"/);
  assert.match(khuzestanPage, /id: "ahvaz-neighborhoods"/);
  assert.match(khuzestanPage, /KHUZESTAN_SERVICE_AREAS\.map/);
  assert.match(khuzestanPage, /AHVAZ_NEIGHBORHOODS\.map/);
  assert.match(khuzestanPage, /buildSchemaGraph\([\s\S]*structuredCities[\s\S]*structuredNeighborhoods/);
});
