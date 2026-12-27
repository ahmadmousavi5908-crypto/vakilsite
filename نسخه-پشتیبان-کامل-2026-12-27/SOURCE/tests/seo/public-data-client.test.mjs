import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("public server data loaders use a stateless Supabase client", () => {
  const client = read("../../src/lib/supabase/public.js");
  const office = read("../../src/lib/public-office-location.js");
  const editorial = read("../../src/lib/mavis/published-editorial.js");
  const officeApi = read("../../src/app/api/office-location/route.js");
  const homepage = read("../../src/app/page.js");
  const homepageOfficeData = read("../../src/components/HomepageOfficeData.jsx");
  const socialLinksApi = read("../../src/app/api/social-links/route.js");
  const socialLinksClient = read("../../src/lib/public-social-links-client.mjs");

  assert.ok(client.includes('from "@supabase/supabase-js"'));
  assert.ok(client.includes("autoRefreshToken: false"));
  assert.ok(client.includes("persistSession: false"));
  assert.ok(client.includes("detectSessionInUrl: false"));

  assert.ok(office.includes("createPublicClient()"));
  assert.ok(office.includes('.eq("is_location_public", true)'));
  assert.ok(office.includes(".select(columns)"));
  assert.ok(office.includes('PUBLIC_OFFICE_LOCATION_COLUMNS =\n  "office_name,city,province,is_location_public"'));
  assert.ok(office.includes('STRUCTURED_DATA_OFFICE_LOCATION_COLUMNS =\n  "office_name,city,province,phone,is_location_public"'));
  assert.ok(!office.includes("address,"));
  assert.ok(!office.includes("latitude"));
  assert.ok(!office.includes("longitude"));
  assert.ok(!office.includes("map_url"));
  assert.ok(office.includes("export async function getPublicOfficeLocation()"));
  assert.ok(office.includes("export async function getOfficeLocationForStructuredData()"));
  assert.ok(office.includes("const OFFICE_LOCATION_QUERY_TIMEOUT_MS = 1_200;"));
  assert.ok(office.includes(".abortSignal(AbortSignal.timeout(OFFICE_LOCATION_QUERY_TIMEOUT_MS))"));
  assert.ok(!office.includes("supabase/server"));

  assert.ok(officeApi.includes("getPublicOfficeLocation()"));
  assert.ok(!officeApi.includes("getOfficeLocationForStructuredData"));
  assert.ok(!homepage.includes("getOfficeLocationForStructuredData()"));
  assert.ok(homepage.includes("<Suspense fallback={<OfficeLocationPublic initialLocation="));
  assert.ok(homepage.includes('city: "اهواز", province: "خوزستان"'));
  assert.ok(homepageOfficeData.includes("cache(getOfficeLocationForStructuredData)"));
  assert.ok(homepageOfficeData.includes("await getCachedOfficeLocation()"));
  assert.ok(homepageOfficeData.includes("initialLocation={displayLocation}"));
  assert.ok(homepageOfficeData.includes("office_name: \"دفتر وکالت سید احمد موسوی\""));
  assert.ok(homepageOfficeData.includes("city: \"اهواز\""));
  assert.ok(homepageOfficeData.includes("province: \"خوزستان\""));
  assert.ok(homepageOfficeData.includes("is_location_public: normalizedLocation.is_location_public"));

  assert.ok(socialLinksApi.includes("createPublicClient()"));
  assert.ok(socialLinksApi.includes("createStaleWhileRevalidateLoader"));
  assert.ok(!socialLinksApi.includes("supabase/server"));
  assert.ok(socialLinksClient.includes('fetcher("/api/social-links")'));
  assert.ok(!socialLinksClient.includes('cache: "no-store"'));

  assert.ok(editorial.includes("createPublicClient()"));
  assert.ok(editorial.includes("get_mavis_published_articles"));
  assert.ok(!editorial.includes("supabase/server"));
});
