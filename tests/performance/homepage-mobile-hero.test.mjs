import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const deferredWidgets = readFileSync(new URL("../../src/components/DeferredHomepageWidgets.jsx", import.meta.url), "utf8");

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

test("loads the homepage service finder only when its section enters the viewport", () => {
  assert.match(
    deferredWidgets,
    /loadComponent=\{loadServiceFinder\}[\s\S]*?rootMargin="0px"/,
    "The service finder must not download or execute near the initial viewport.",
  );
});
