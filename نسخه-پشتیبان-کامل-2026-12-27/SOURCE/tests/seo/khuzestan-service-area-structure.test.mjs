import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(new URL("../../src/app/locations/khuzestan/page.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../../src/styles/non-home-pages.css", import.meta.url), "utf8");

test("renders Khuzestan cities and Ahvaz neighborhoods as semantic lists", () => {
  assert.match(page, /<h2 id="khuzestan-cities-title">/);
  assert.match(page, /<ul className="practice-city-list" aria-labelledby="khuzestan-cities-title">/);
  assert.match(page, /KHUZESTAN_SERVICE_AREAS\.map\(\(area\) => <li key=\{area\}>\{area\}<\/li>\)/);

  assert.match(page, /<h2 id="ahvaz-neighborhoods-title">/);
  assert.match(page, /<ul className="practice-city-list" aria-labelledby="ahvaz-neighborhoods-title">/);
  assert.match(page, /AHVAZ_NEIGHBORHOODS\.map\(\(neighborhood\) => <li key=\{neighborhood\}>\{neighborhood\}<\/li>\)/);

  assert.doesNotMatch(page, /<div className="practice-city-list">/);
  assert.match(styles, /\.practice-city-list\{[^}]*padding:0;list-style:none/);
  assert.match(styles, /\.practice-city-list li\{/);
  assert.doesNotMatch(styles, /\.practice-city-list span\{/);
});
