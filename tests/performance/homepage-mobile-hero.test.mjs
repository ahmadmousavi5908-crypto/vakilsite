import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const deferredWidgets = readFileSync(new URL("../../src/components/DeferredHomepageWidgets.jsx", import.meta.url), "utf8");
const layout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");
const packageJson = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const deployWorkflow = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");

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



test("server-renders the homepage request form and defers only the lower-priority footer module", () => {
  assert.match(deferredWidgets, /dynamic\(\(\) => import\("\.\/RequestForm"\)\)/);
  assert.match(deferredWidgets, /<DynamicRequestForm services=\{services\} \/>/);
  assert.doesNotMatch(deferredWidgets, /loadRequestForm|rootMargin="3600px 0px"/);
  assert.match(deferredWidgets, /loadComponent=\{loadSocialLinks\}[\s\S]*?rootMargin="3200px 0px"[\s\S]*?preloadOnIdle/);
  assert.match(deferredWidgets, /requestIdleCallback\(preload, \{ timeout: 900 \}\)/);
  assert.match(deferredWidgets, /loadPromiseRef\.current/);
});


test("keeps the consultation form section observable instead of skipping its layout", () => {
  assert.doesNotMatch(css, /\.contact-section\s*\{[^}]*content-visibility:\s*auto;/s);
  assert.doesNotMatch(css, /\.contact-section\s*\{[^}]*contain-intrinsic-size:\s*auto none auto 64rem;/s);
});

test("generates the local font referenced by CSS without preloading it on the critical path", () => {
  assert.match(css, /@font-face[\s\S]*?url\(["']?\/fonts\/Vazirmatn-variable[.]woff2/);
  assert.doesNotMatch(layout, /Vazirmatn-variable[.]woff2/);
  assert.match(packageJson.scripts.prebuild, /prepare-local-font/);
  assert.match(packageJson.scripts.predev, /prepare-local-font/);
  assert.match(deployWorkflow, /node scripts\/prepare-local-font[.]mjs/);
  assert.match(deployWorkflow, /[.]open-next\/assets\/fonts\/Vazirmatn-variable[.]woff2/);
  assert.match(deployWorkflow, /fonts\/Vazirmatn-variable[.]woff2/);
  assert.match(deployWorkflow, /wOF2/);
});
