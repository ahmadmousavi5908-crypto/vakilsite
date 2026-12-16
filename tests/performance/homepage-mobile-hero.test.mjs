import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const deferredWidgets = readFileSync(new URL("../../src/components/DeferredHomepageWidgets.jsx", import.meta.url), "utf8");
const layout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");
const packageJson = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const deployWorkflow = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
const conversionWidgets = readFileSync(new URL("../../src/components/HomepageConversionWidgets.jsx", import.meta.url), "utf8");

test("keeps the mobile homepage hero compact without changing desktop layout", () => {
  const marker = "Compact only the mobile homepage hero";
  const start = css.lastIndexOf(marker);
  assert.notEqual(start, -1, "Mobile hero optimization must remain explicit");
  const rules = css.slice(start);
  assert.match(rules, /@media \(max-width: 700px\)/);
  assert.match(rules, /\.hero \.hero-grid\s*\{[^}]*padding-top:\s*34px;[^}]*padding-bottom:\s*40px;/s);
  assert.match(rules, /\.hero h1\s*\{[^}]*font-size:\s*32px;[^}]*line-height:\s*1\.55;/s);
  assert.match(rules, /\.hero \.hero-actions\s*\{[^}]*margin-top:\s*18px;/s);
  assert.match(rules, /\.hero \.hero-points\s*\{[^}]*margin-top:\s*18px;/s);
  assert.match(rules, /\.hero \.hero-visual\s*\{[^}]*margin-top:\s*0;/s);
});

test("starts the homepage service finder before it reaches the mobile viewport", () => {
  assert.match(
    deferredWidgets,
    /loadComponent=\{loadServiceFinder\}[\s\S]*?rootMargin="1200px 0px"/,
    "The service finder must start loading ahead of the viewport, without preloading on idle.",
  );
});



test("keeps the consultation form and footer contacts in the initial homepage render", () => {
  assert.match(homepage, /HomepageRequestForm, HomepageFooterContacts/);
  assert.match(homepage, /<HomepageRequestForm services=\{requestServices\} \/>/);
  assert.match(homepage, /<HomepageFooterContacts \/>/);
  assert.match(conversionWidgets, /dynamic\(\(\) => import\("\.\/RequestForm"\)/);\n  assert.match(conversionWidgets, /dynamic\(\(\) => import\("\.\/SocialLinksPublic"\)/);\n  assert.doesNotMatch(conversionWidgets, /ssr:\s*false/);
  assert.doesNotMatch(homepage, /DeferredRequestForm|DeferredSocialLinks/);
  assert.match(deferredWidgets, /loadComponent=\{loadServiceFinder\}[\s\S]*?rootMargin="1200px 0px"/);
});


test("keeps the consultation form section observable instead of skipping its layout", () => {
  assert.doesNotMatch(css, /\.contact-section\s*\{[^}]*content-visibility:\s*auto;/s);
  assert.doesNotMatch(css, /\.contact-section\s*\{[^}]*contain-intrinsic-size:\s*auto none auto 64rem;/s);
});

test("does not preload or generate an unused local font on the critical path", () => {
  assert.doesNotMatch(layout, /Vazirmatn-variable[.]woff2/);
  assert.doesNotMatch(packageJson.scripts.prebuild, /prepare-local-font/);
  assert.doesNotMatch(packageJson.scripts.predev, /prepare-local-font/);
  assert.doesNotMatch(deployWorkflow, /verify_edge_hit "\/fonts\/Vazirmatn-variable[.]woff2"/);
  assert.doesNotMatch(deployWorkflow, /Vazirmatn browser\/CDN cache policy mismatch/);
});
