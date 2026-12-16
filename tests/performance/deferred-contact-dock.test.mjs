import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createPublicSocialLinksLoader } from "../../src/lib/public-social-links-client.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const layout = read("../../src/app/layout.js");
const deferredDock = read("../../src/components/DeferredSocialContactDock.jsx");
const dock = read("../../src/components/SocialContactDock.jsx");
const toggle = read("../../src/components/SocialContactDockToggle.jsx");
const styles = read("../../src/app/globals.css");
const socialLoader = read("../../src/lib/public-social-links-client.mjs");
const menuController = read("../../src/components/GlobalMobileMenuController.jsx");
const profileController = read("../../src/components/AttorneyProfileDockController.jsx");
const socialLinks = read("../../src/components/SocialLinksPublic.jsx");
const socialLinksRoute = read("../../src/app/api/social-links/route.js");
const homepage = read("../../src/app/page.js");
const conversionWidgets = read("../../src/components/HomepageConversionWidgets.jsx");
const requestForm = read("../../src/components/RequestForm.jsx");
const dismissButton = read("../../src/components/DockDismissButton.jsx");

test("the root layout mounts the deferred contact dock shell", () => {
  assert.match(layout, /import DeferredSocialContactDock from "\.\.\/components\/DeferredSocialContactDock"/);
  assert.match(layout, /<DeferredSocialContactDock \/>/);
  assert.match(layout, /import GlobalMobileMenuController from "\.\.\/components\/GlobalMobileMenuController"/);
  assert.match(layout, /import AttorneyProfileDockController from "\.\.\/components\/AttorneyProfileDockController"/);
  assert.ok(layout.indexOf("<GlobalMobileMenu />") < layout.indexOf("<GlobalMobileMenuController />"));
  assert.ok(layout.indexOf("<AttorneyProfileDock />") < layout.indexOf("<AttorneyProfileDockController />"));
  assert.doesNotMatch(layout, /import SocialContactDock from/);
});


test("mounts independent global dismissal controllers and coordinates all three docks", () => {
  assert.match(menuController, /document\.addEventListener\("pointerdown", closeOnOutside, true\)/);
  assert.match(menuController, /document\.addEventListener\("keydown", closeOnEscape\)/);
  assert.match(menuController, /root\.addEventListener\("toggle", handleToggle\)/);
  assert.match(menuController, /window\.dispatchEvent\(new CustomEvent\("vakilsite:dock-open", \{ detail: "menu" \}\)\)/);
  assert.match(menuController, /window\.addEventListener\("vakilsite:dock-open", closeOnOtherDock\)/);
  assert.match(profileController, /document\.addEventListener\("pointerdown", closeOnOutside, true\)/);
  assert.match(profileController, /document\.addEventListener\("keydown", closeOnEscape\)/);
  assert.match(profileController, /window\.addEventListener\("vakilsite:dock-open", closeOnOtherDock\)/);
  assert.match(dock, /window\.addEventListener\("vakilsite:dock-open", onOtherDock\)/);
  assert.doesNotMatch(dock, /profileRoot|mobileMenuRoot|onProfileToggle|onMobileMenuToggle/);
});

test("keeps dock code intent-gated and warms public contact data after DOM readiness and idle", () => {
  assert.ok(deferredDock.includes('const loadSocialContactDock = () => import("./SocialContactDock")'));
  assert.ok(deferredDock.includes("dynamic(loadSocialContactDock"));
  assert.ok(deferredDock.includes('window.addEventListener("DOMContentLoaded", scheduleIdleDataPreload'));
  assert.ok(deferredDock.includes('document.readyState === "loading"'));
  assert.ok(deferredDock.includes('window.removeEventListener("DOMContentLoaded", scheduleIdleDataPreload'));
  assert.ok(!deferredDock.includes('window.addEventListener("load", scheduleIdleDataPreload'));
  assert.ok(deferredDock.includes('window.requestIdleCallback(preloadData, { timeout: 500 })'));
  assert.ok(deferredDock.includes("window.setTimeout(preloadData, 300)"));
  assert.ok(deferredDock.includes('"pointerenter"'));
  assert.ok(deferredDock.includes('"focusin"'));
  assert.ok(deferredDock.includes('"touchstart"'));
  assert.ok(deferredDock.includes("loadPublicSocialLinks"));
  assert.ok(deferredDock.includes("if (!dockPreloaded)"));
  assert.ok(deferredDock.includes("return <DynamicSocialContactDock initialOpen />"));
  assert.ok(deferredDock.includes("<SocialContactDockToggle onClick={() => setActivated(true)} />"));
  assert.ok(socialLoader.includes("cachedResult"));
  assert.ok(socialLoader.includes("cacheTtlMs = 15_000"));
  assert.ok(socialLoader.includes("fetch(url, options)"));
});

test("reuses the public contact response while it is fresh", async () => {
  let calls = 0;
  const load = createPublicSocialLinksLoader(async () => {
    calls += 1;
    return {
      ok: true,
      headers: { get: () => "public, max-age=30, stale-while-revalidate=300" },
      json: async () => ({ links: [{ id: "whatsapp" }], channels: [] }),
    };
  });

  const first = await load();
  const second = await load();
  assert.equal(calls, 1);
  assert.strictEqual(second, first);
  assert.equal(second.links[0].id, "whatsapp");
});

test("does not cache a no-store contact response", async () => {
  let calls = 0;
  const load = createPublicSocialLinksLoader(async () => {
    calls += 1;
    return {
      ok: true,
      headers: { get: () => "no-store" },
      json: async () => ({ links: [], channels: [] }),
    };
  });

  await load();
  await load();
  assert.equal(calls, 2);
});
test("server-renders conversion-critical request form and footer contact links", () => {
  assert.match(homepage, /HomepageRequestForm, HomepageFooterContacts/);
  assert.match(homepage, /<HomepageRequestForm services=\{requestServices\} \/>/);
  assert.match(homepage, /<HomepageFooterContacts \/>/);
  assert.match(conversionWidgets, /dynamic\(\(\) => import\("\.\/RequestForm"\)/);\n  assert.match(conversionWidgets, /dynamic\(\(\) => import\("\.\/SocialLinksPublic"\)/);\n  assert.doesNotMatch(conversionWidgets, /ssr:\s*false/);
  assert.doesNotMatch(homepage, /DeferredRequestForm|DeferredSocialLinks/);
  assert.doesNotMatch(socialLinks, /new IntersectionObserver/);
  assert.doesNotMatch(socialLinks, /rootRef/);
  assert.ok(socialLinks.includes("loadPublicSocialLinks()"));
  assert.match(socialLinksRoute, /"Cache-Control": "public, max-age=30, stale-while-revalidate=300"/);
  assert.match(socialLinksRoute, /"Cloudflare-CDN-Cache-Control": "public, max-age=120, stale-while-revalidate=300"/);
  assert.match(socialLinksRoute, /headers: \{ "Cache-Control": "no-store" \}/);
});

test("shows fallback request channels immediately and merges managed channels after fetch", () => {
  assert.match(requestForm, /useState\(\(\) => buildFallbackPublicContactChannels\(\)\.filter\(\(channel\) => channel\.platform !== "phone"\)\)/);
  assert.match(requestForm, /mergePublicContactChannels\(data\.channels, data\.links\)/);
});

test("outside taps hit a real full-screen dismiss button for both details docks", () => {
  assert.match(dismissButton, /root\.removeAttribute\("open"\)/);
  assert.match(dismissButton, /root\.querySelector\("summary"\)\?\.focus/);
  assert.match(read("../../src/components/GlobalMobileMenu.jsx"), /DockDismissButton targetId="site-mobile-menu-root"/);
  assert.match(read("../../src/components/AttorneyProfileDock.jsx"), /DockDismissButton targetId="attorney-profile-dock-root"/);
  assert.match(styles, /#site-mobile-menu-root\[open\] > \.dock-dismiss-backdrop/);
  assert.match(styles, /\.attorney-profile-dock-root\[open\] > \.dock-dismiss-backdrop/);
  assert.match(styles, /\.dock-dismiss-backdrop\s*\{[^}]*position: fixed;[^}]*inset: 0;/s);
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
