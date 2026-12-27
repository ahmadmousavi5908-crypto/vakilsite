import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const mobile = JSON.parse(readFileSync(new URL("../../.lighthouserc.mobile.json", import.meta.url), "utf8"));
const desktop = JSON.parse(readFileSync(new URL("../../.lighthouserc.desktop.json", import.meta.url), "utf8"));
const noPrecursor = JSON.parse(readFileSync(new URL("../../.lighthouserc.homepage-no-precursor.json", import.meta.url), "utf8"));
const workflow = readFileSync(new URL("../../.github/workflows/lighthouse-production.yml", import.meta.url), "utf8");
const deployWorkflow = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");

const expectedUrls = [
  "https://vakilahmadmousavi.ir/",
  "https://vakilahmadmousavi.ir/services",
  "https://vakilahmadmousavi.ir/about",
  "https://vakilahmadmousavi.ir/locations/khuzestan",
  "https://vakilahmadmousavi.ir/services/family-law",
  "https://vakilahmadmousavi.ir/services/criminal-law",
  "https://vakilahmadmousavi.ir/services/property-law",
  "https://vakilahmadmousavi.ir/services/registration-law",
  "https://vakilahmadmousavi.ir/services/contracts-and-obligations",
  "https://vakilahmadmousavi.ir/services/claims-and-enforcement",
  "https://vakilahmadmousavi.ir/services/legal-consultation",
  "https://vakilahmadmousavi.ir/services/labor-social-security",
  "https://vakilahmadmousavi.ir/services/administrative-law",
  "https://vakilahmadmousavi.ir/services/tax-law",
  "https://vakilahmadmousavi.ir/services/insurance-liability",
  "https://vakilahmadmousavi.ir/services/commercial-law",
  "https://vakilahmadmousavi.ir/services/inheritance-estate",
  "https://vakilahmadmousavi.ir/mavis-offline/",
];

test("mobile Lighthouse config audits every practice area and conversion landing page", () => {
  assert.deepEqual(mobile.ci.collect.url, expectedUrls);
  assert.equal(mobile.ci.collect.numberOfRuns, 1);
  assert.equal(mobile.ci.collect.settings.formFactor, "mobile");
  assert.equal(mobile.ci.collect.settings.throttlingMethod, "simulate");
  assert.equal(mobile.ci.collect.settings.locale, "fa-IR");
});

test("isolates the Cloudflare Precursor script in a browser-only diagnostic without changing production settings", () => {
  const patterns = noPrecursor.ci.collect.settings.blockedUrlPatterns;
  assert.deepEqual(noPrecursor.ci.collect.url, ["https://vakilahmadmousavi.ir/"]);
  assert.equal(noPrecursor.ci.collect.numberOfRuns, 3);
  assert.equal(noPrecursor.ci.collect.settings.formFactor, "mobile");
  assert.equal(noPrecursor.ci.collect.settings.throttlingMethod, "simulate");
  assert.equal(noPrecursor.ci.upload.outputDir, "lighthouse-reports/homepage-no-precursor");
  assert.ok(patterns.length >= 1);
  assert.ok(patterns.every((pattern) => pattern.includes("/precursor/")));
  assert.match(workflow, /Run three homepage Lighthouse audits with Precursor blocked in the test browser/);
  assert.match(workflow, /blockedUrlPatterns did not isolate the request/);
});

test("desktop Lighthouse config audits every practice area and conversion landing page", () => {
  assert.deepEqual(desktop.ci.collect.url, expectedUrls);
  assert.equal(desktop.ci.collect.settings.preset, "desktop");
});

test("Lighthouse assertions start as warnings and reports remain private artifacts", () => {
  for (const config of [mobile, desktop]) {
    assert.equal(config.ci.upload.target, "filesystem");
    assert.ok(config.ci.upload.outputDir.startsWith("lighthouse-reports/"));
    for (const severity of Object.values(config.ci.assert.assertions)) {
      assert.equal(severity[0], "warn");
    }
  }
  assert.doesNotMatch(JSON.stringify([mobile, desktop]), /temporary-public-storage|lhci\.example/);
});

test("production Lighthouse workflow is pinned, scheduled and manually runnable", () => {
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /paths:\s*[\s\S]*?\.lighthouserc\.mobile\.json/u);
  assert.match(workflow, /cron: "17 2 \* \* 1"/);
  assert.match(workflow, /@lhci\/cli@0\.16\.1/);
  assert.match(workflow, /actions\/upload-artifact@v7\.0\.2/);
  assert.match(workflow, /retention-days: 30/);
  assert.match(workflow, /lighthouse-reports\//);
});

test("runs Lighthouse for monitoring config changes and manual dispatch while keeping scheduled runs opt-in", () => {
  assert.match(workflow, /if: vars\.ENABLE_GITHUB_LIGHTHOUSE == 'true' \|\| github\.event_name == 'push' \|\| github\.event_name == 'workflow_dispatch'/);
  assert.match(workflow, /cron: "17 2 \* \* 1"/);
  assert.match(deployWorkflow, /if: github\.event_name == 'push' && vars\.ENABLE_GITHUB_LIGHTHOUSE == 'true'/);
});

test("records edge cache time-to-first-byte for each verified public route", () => {
  assert.match(deployWorkflow, /%\{time_starttransfer\}/);
  assert.match(deployWorkflow, /ttfb_seconds=/);
});

test("warms edge cache over one persistent connection and logs privacy-safe diagnostics", () => {
  const cacheFunction = deployWorkflow.match(/verify_edge_hit\(\)\s*\{([\s\S]*?)\n\s*\}/u)?.[1] ?? "";
  assert.match(cacheFunction, /--dump-header "\$headers_file"/);
  assert.equal((cacheFunction.match(/"\$base\$path"/g) ?? []).length, 3);
  assert.match(cacheFunction, /mapfile -t metrics/);
  assert.match(cacheFunction, /cf-ray:/);
  assert.match(cacheFunction, /set_cookie=/);
  assert.match(cacheFunction, /time_starttransfer/);
  assert.match(cacheFunction, /Expected a warm edge cache hit/);
  assert.doesNotMatch(cacheFunction, /Cookie:\s*\$\{?cookie/i);
});

test("homepage preloads responsive AVIF with WebP fallback and preserves portrait sizing", () => {
  const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
  const imagePreparation = readFileSync(new URL("../../scripts/prepare-hero-image.mjs", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");

  assert.ok(homepage.includes("preload(HERO_IMAGE_AVIF_SRC, {"));
  assert.ok(homepage.includes('type: "image/avif"'));
  assert.ok(homepage.includes("imageSrcSet: HERO_IMAGE_AVIF_SRCSET"));
  assert.ok(homepage.includes("<source"));
  assert.ok(homepage.includes('type="image/avif"'));
  assert.ok(homepage.includes("srcSet={HERO_IMAGE_AVIF_SRCSET}"));
  assert.ok(homepage.includes("srcSet={HERO_IMAGE_SRCSET}"));
  assert.ok(homepage.includes('className="lawyer-photo-image"'));
  assert.ok(homepage.includes('decoding="async"'));
  assert.ok(homepage.includes("<picture>"));
  assert.ok(imagePreparation.includes('format: "avif"'));
  assert.ok(imagePreparation.includes("maxBytes: 30000"));
  assert.ok(imagePreparation.includes("smallerThan: webp.size"));
  assert.ok(styles.includes(".lawyer-photo-wrap>picture{display:block;width:100%;height:100%}"));
  assert.ok(styles.includes(".lawyer-photo-wrap picture > img"));
});
