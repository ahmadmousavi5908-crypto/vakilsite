import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const mobile = JSON.parse(readFileSync(new URL("../../.lighthouserc.mobile.json", import.meta.url), "utf8"));
const desktop = JSON.parse(readFileSync(new URL("../../.lighthouserc.desktop.json", import.meta.url), "utf8"));
const workflow = readFileSync(new URL("../../.github/workflows/lighthouse-production.yml", import.meta.url), "utf8");

const expectedMobileUrls = [
  "https://vakilahmadmousavi.ir/",
  "https://vakilahmadmousavi.ir/services",
  "https://vakilahmadmousavi.ir/services/property-law",
  "https://vakilahmadmousavi.ir/services/criminal-law",
  "https://vakilahmadmousavi.ir/services/family-law",
  "https://vakilahmadmousavi.ir/services/registration-law",
  "https://vakilahmadmousavi.ir/services/administrative-law",
];

test("mobile Lighthouse config audits all critical Persian landing pages", () => {
  assert.deepEqual(mobile.ci.collect.url, expectedMobileUrls);
  assert.equal(mobile.ci.collect.numberOfRuns, 3);
  assert.equal(mobile.ci.collect.settings.formFactor, "mobile");
  assert.equal(mobile.ci.collect.settings.throttlingMethod, "simulate");
  assert.equal(mobile.ci.collect.settings.locale, "fa-IR");
});

test("desktop Lighthouse config audits the core conversion pages", () => {
  assert.deepEqual(desktop.ci.collect.url, [
    "https://vakilahmadmousavi.ir/",
    "https://vakilahmadmousavi.ir/services/property-law",
    "https://vakilahmadmousavi.ir/services/registration-law",
  ]);
  assert.equal(desktop.ci.collect.numberOfRuns, 2);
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
