import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const layout = read("../../src/app/layout.js");
const deferredDock = read("../../src/components/DeferredSocialContactDock.jsx");
const dock = read("../../src/components/SocialContactDock.jsx");
const toggle = read("../../src/components/SocialContactDockToggle.jsx");
const styles = read("../../src/app/globals.css");
const socialLoader = read("../../src/lib/public-social-links-client.mjs");

test("the root layout mounts the deferred contact dock shell", () => {
  assert.match(layout, /import DeferredSocialContactDock from "\.\.\/components\/DeferredSocialContactDock"/);
  assert.match(layout, /<DeferredSocialContactDock \/>/);
  assert.doesNotMatch(layout, /import SocialContactDock from/);
});

test("the full contact dock is loaded only after the launcher is activated", () => {
  assert.match(deferredDock, /dynamic\s*\(\s*\(\)\s*=>\s*import\("\.\/SocialContactDock"\)/);
  assert.match(deferredDock, /ssr:\s*false/);
  assert.match(deferredDock, /const \[activated, setActivated\] = useState\(false\)/);
  assert.match(deferredDock, /if \(activated\)\s*\{\s*return <DynamicSocialContactDock initialOpen \/>/);
  assert.match(deferredDock, /<SocialContactDockToggle onClick=\{\(\) => setActivated\(true\)\} \/>/);
});

test("the deferred dock opens on first activation and preserves lazy contact loading", () => {
  assert.match(dock, /export default function SocialContactDock\(\{ initialOpen = false \} = \{\}\)/);
  assert.match(dock, /const \[open, setOpen\] = useState\(initialOpen\)/);
  assert.match(dock, /if \(!open \|\| loadedLinksRef\.current\) return undefined/);
  assert.match(dock, /initialOpenEventSentRef\.current = true/);
  assert.match(dock, /loadPublicSocialLinks\(\)/);
  assert.match(dock, /<SocialContactDockToggle open=\{open\} onClick=\{toggleOpen\} \/>/);
});

test("the shared contact launcher retains accessible labels and the existing visual dimensions", () => {
  assert.match(toggle, /className="site-contact-toggle"/);
  assert.match(toggle, /aria-expanded=\{open\}/);
  assert.match(toggle, /aria-controls=\{open \? "contact-dock-panel" : undefined\}/);
  assert.match(toggle, /width: 54/);
  assert.match(toggle, /height: 54/);
  assert.match(toggle, /background: "#16a34a"/);
  assert.match(styles, /\.site-contact-launcher\s*\{\s*right: clamp\(24px, 2\.5vw, 36px\) !important;/);
});
