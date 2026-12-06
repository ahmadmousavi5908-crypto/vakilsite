import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../../public/mavis-offline/", import.meta.url);
const [html, app, worker, dock, contactDock, contactChannels] = await Promise.all([
  readFile(new URL("index.html", root), "utf8"),
  readFile(new URL("app.js", root), "utf8"),
  readFile(new URL("sw.js", root), "utf8"),
  readFile(new URL("../../src/components/mavis/MavisAvatarDock.jsx", import.meta.url), "utf8"),
  readFile(new URL("../../src/components/SocialContactDock.jsx", import.meta.url), "utf8"),
  readFile(new URL("contact-channels.mjs", root), "utf8"),
]);

test("includes MAVIS in mobile and desktop Lighthouse performance coverage", async () => {
  for (const filename of [".lighthouserc.mobile.json", ".lighthouserc.desktop.json"]) {
    const config = JSON.parse(await readFile(new URL("../../" + filename, import.meta.url), "utf8"));
    assert.ok(config.ci.collect.url.includes("https://vakilahmadmousavi.ir/mavis-offline/"), filename);
  }
});

test("offline service worker precaches every runtime dependency", () => {
  for (const asset of ["index.html", "app.js", "search.mjs", "answer.mjs", "knowledge.json", "intake.html", "intake.js", "intake-core.mjs", "contact-channels.mjs", "mavis-welcome-hero-420.webp", "mavis-welcome-hero-780.webp"]) {
    assert.ok(worker.includes("/mavis-offline/" + asset), "missing precache asset: " + asset);
  }
  assert.ok(worker.includes("mavis-offline-v1.3.11-20261206"));
  assert.match(worker, /cache\.addAll\(ASSETS\)/);
  assert.ok(!worker.includes("/mavis-offline/published-articles.json"), "optional article data must not delay offline shell installation");
  assert.match(worker, /self\.skipWaiting\(\)/);
});

test("starts service-worker installation before waiting for optional published articles", () => {
  const searchReady = app.indexOf('$("submit").disabled=false');
  const workerRegister = app.indexOf('navigator.serviceWorker.register("./sw.js"');
  const articleWait = app.indexOf("await articlesPromise");
  assert.ok(searchReady >= 0 && workerRegister > searchReady && articleWait > workerRegister);
  assert.match(app, /let offlineCacheState="pending";function updateCacheStatus\(state\)\{offlineCacheState=state;/);
  assert.match(app, /updateCacheStatus\(offlineCacheState\)/);
});

test("offline readiness is not announced before service-worker activation", () => {
  assert.match(app, /updateCacheStatus\("pending"\)/);
  assert.match(app, /worker\.state==="activated"\)updateCacheStatus\("ready"\)/);
  assert.match(app, /worker\.state==="redundant"\)updateCacheStatus\("failed"\)/);
  assert.match(app, /updateCacheStatus\("unsupported"\)/);
});

test("offline answer panel has visible provenance and accessible live-region markup", () => {
  assert.match(html, /id="offline-answer"[^>]*aria-live="polite"/);
  assert.match(html, /\.answer-card\{/);
  assert.match(html, /\.panel:has\(\+ #offline-answer:not\(\[hidden\]\)\)/);
  assert.match(html, /\.panel\[aria-labelledby="search-title"\]\{margin-bottom:0;[^}]*border-bottom:0/);
  assert.match(html, /#offline-answer\{margin:0;[^}]*border-top:0;border-bottom:0/);
  assert.match(html, /\.panel\[aria-labelledby="source-registry-title"\]\{margin-top:0!important;border-top:0/);
  assert.match(html, /\.answer-source-status/);
  assert.match(html, /\.answer-caution/);
  assert.match(html, /\.user-message\{/);
  assert.match(app, /function renderAnswer\(answer,query,records\)/);
  assert.match(app, /render\(records,resultRoot\)/);
  assert.match(html, /id="conversation-history"/);
  assert.doesNotMatch(html, /id="results"/);
  assert.ok(html.indexOf('id="intake-section"') > html.indexOf('id="offline-answer"'));
  assert.match(html, /ماویس دستیار هوشمند راهنمایی اولیه است؛ این ابزار مدل زبانی مولد یا جایگزین مشاوره حقوقی و بررسی تخصصی وکیل نیست/);
  assert.match(html, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(html, /#intake-section \.grid,#intake-section \.document-checklist\{grid-template-columns:1fr\}/);
  assert.doesNotMatch(app, /localStorage|sessionStorage|indexedDB/);
  assert.match(app, /root\.append\(turn\)/);
});


test("offline startup tolerates optional status elements omitted from the page", () => {
  assert.doesNotMatch(html, /id="(?:network-status|network-dot|bundle-status)"/);
  assert.match(app, /const status=\$\("network-status"\);const dot=\$\("network-dot"\);if\(status\)/);
  assert.match(app, /const status=\$\("bundle-status"\);if\(status\)/);
});

test("search controls are bound before asynchronous startup", () => {
  assert.match(app, /function bindSearchControls\(\)/);
  assert.ok(app.indexOf("bindSearchControls();") >= 0);
  assert.ok(app.indexOf("bindSearchControls();") < app.indexOf("boot();"));
});

test("offline page clearly limits the guarantee to the cached route and downloaded data", () => {
  assert.match(html, /یک‌بار با اینترنت باز کنید/);
  assert.match(html, /ارسال درخواست به دفتر بدون اتصال انجام نمی‌شود/);
  assert.match(html, /noindex,follow/);
});

test("MAVIS opens one local conversation with an embedded conditional intake", async () => {
  const intake = await readFile(new URL("intake.html", root), "utf8");
  assert.match(dock, /href="\/mavis-offline\/"/);
  assert.ok(dock.includes('<a\n        href="/mavis-offline/"'));
  assert.ok(!dock.includes('from "next/link"'));
  assert.ok(contactDock.includes("buildPublicDockContactItems({ links, channels })"));
  assert.match(html, /id="intake-section" class="panel"/);
  assert.doesNotMatch(html, /id="intake-section"[^>]*hidden/);
  assert.match(html, /class="welcome-hero"/);
  assert.match(html, /src="\/mavis-offline\/mavis-welcome-hero-780\.webp"/);
  assert.match(html, /width="780" height="1170"/);
  assert.match(html, /loading="eager" fetchpriority="high"/);
  assert.match(html, /width:100%;max-width:390px;height:auto;object-fit:contain/);
  assert.doesNotMatch(html, /\.welcome-portrait img\{[^}]*transform:/);
  assert.match(html, /سلام، من ماویس هستم/);
  assert.match(html, /دستیار هوشمند موسوی/);
  assert.match(html, /پرسش حقوقی‌تان را همین‌جا مطرح کنید/);
  assert.match(html, /ارتباط مستقیم با دفتر وکیل موسوی/);
  assert.match(html, /از طریق پیام‌رسان ثبت‌شده در پنل مدیریت دفتر ارتباط بگیرید/);
  assert.match(app, /پیام به واتساپ دفتر/);
  assert.match(html, /id="mavis-office-contact"[^>]*href="\/#contact"/);
  assert.doesNotMatch(html, /href="https:\/\/wa\.me\/989169165902"/);
  assert.match(app, /getPublicSocialChannels\(\)/);
  assert.match(contactChannels, /cache: "no-store"/);
  assert.match(contactChannels, /channelsRequest = null/);
  assert.ok(html.indexOf('class="welcome-portrait"') < html.indexOf('class="welcome-copy"'));
  assert.doesNotMatch(html, /class="statusbar"|id="bundle-status"/);
  assert.match(app, /const section=\$\("intake-section"\)/);
  assert.match(app, /if\(section\)\{section\.hidden=false/);
  assert.match(html, /id="intake-form"/);
  assert.match(html, /id="intake-guidance"/);
  assert.doesNotMatch(html, /href="\.\/intake\.html"/);
  assert.doesNotMatch(html, /data-step-panel|data-next-step|data-prev-step|class="stepper"/);
  assert.match(app, /import "\.\/intake\.js"/);
  assert.match(app, /detectIntakeTopic\(raw\)/);
  assert.match(app, /mavis:topic-detected/);
  assert.match(app, /PUBLISHED_ARTICLES_URL/);
  assert.match(app, /corpus\.records\.push\(\.\.\.articleRecords\)/);
  assert.match(intake, /name="caseConsent"/);
  assert.match(intake, /name="thirdPartyNotice"/);
  assert.match(intake, /name="marketingConsent"/);
  assert.match(html, /id="contact-channels"/);
  assert.match(html, /انتخاب پیام‌رسان دفتر/);
  assert.match(html, /متن کپی و صفحه پیام‌رسان باز می‌شود/);
  assert.ok(html.indexOf('id="contact-channels"') < html.indexOf('id="preview"'));
  assert.match(intake, /id="copy-open"/);
  assert.match(intake, /id="contact-channels"/);
  assert.match(intake, /انتخاب پیام‌رسان دفتر/);
  assert.match(intake, /متن کپی و صفحه پیام‌رسان باز می‌شود/);
  const intakeScript = await readFile(new URL("intake.js", root), "utf8");
  assert.ok(!intakeScript.includes("navigator.share"));
  assert.match(intake, /هیچ پیامی بدون اقدام نهایی شما ارسال نمی‌شود/);
  assert.match(intake, /data-step-panel="1"/);
  assert.match(intake, /data-step-panel="4"/);
  assert.match(intake, /name="contactWindow"/);
  assert.match(intake, /name="urgentSignal"/);
  assert.match(intake, /data-next-step="2"/);
  assert.match(intake, /data-prev-step="3"/);
});

test("preloads the core knowledge bundle while parsing the MAVIS document", () => {
  assert.ok(html.includes('<link rel="preload" href="./knowledge.json" as="fetch" crossorigin>'));
});

test("offline search becomes available after the core library, without waiting for published articles", () => {
  const articleFetch = app.indexOf('const articlesPromise=fetch(PUBLISHED_ARTICLES_URL');
  const coreFetch = app.indexOf('await fetch(DATA_URL');
  const enableSearch = app.indexOf('$("submit").disabled=false');
  const waitForArticles = app.indexOf('await articlesPromise');
  assert.ok(articleFetch >= 0 && articleFetch < coreFetch, "published articles should start loading in parallel");
  assert.ok(coreFetch < enableSearch && enableSearch < waitForArticles, "core search should unlock before optional article data finishes");
  assert.match(app, /if\(articleResponse\?\.ok\)/);
});

test("MAVIS welcome image uses responsive WebP variants and remains precached offline", async () => {
  const optimizer = await readFile(new URL("../../scripts/prepare-mavis-hero-image.mjs", import.meta.url), "utf8");
  assert.ok(html.includes('src="/mavis-offline/mavis-welcome-hero-780.webp"'));
  assert.ok(html.includes('srcset="/mavis-offline/mavis-welcome-hero-420.webp 420w, /mavis-offline/mavis-welcome-hero-780.webp 780w"'));
  assert.ok(html.includes('sizes="(max-width: 620px) min(88vw, 390px), 390px"'));
  assert.ok(worker.includes("mavis-welcome-hero-420.webp"));
  assert.ok(worker.includes("mavis-welcome-hero-780.webp"));
  assert.ok(worker.includes("mavis-offline-v1.3.11-20261206"));
  assert.ok(!worker.includes('"/mavis-offline/mavis-welcome-hero.webp"'));
  assert.ok(optimizer.includes("sharp-cli@6.1.0"));
  assert.ok(optimizer.includes("mavis-welcome-hero-${variant.width}.webp"));
  assert.ok(optimizer.includes("{ width: 420, height: 630, quality: 80 }"));
  assert.ok(optimizer.includes("{ width: 780, height: 1170, quality: 72 }"));
});

test("all floating launchers use desktop-only safe insets", async () => {
  const globalCss = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const mavisComponent = await readFile(new URL("../../src/components/mavis/MavisAvatarDock.jsx", import.meta.url), "utf8");
  const attorney = await readFile(new URL("../../src/components/AttorneyProfileDock.jsx", import.meta.url), "utf8");
  assert.ok(globalCss.includes(".mavis-avatar-dock-root"));
  assert.ok(globalCss.includes("@media (min-width: 701px)"));
  assert.ok(globalCss.includes("left: clamp(36px, 3vw, 44px);"));
  assert.ok(mavisComponent.includes('className="mavis-avatar-dock-root"'));
  assert.ok(globalCss.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(attorney.includes('className="attorney-profile-dock-root"'));
  assert.ok(attorney.includes("@media (min-width: 701px)"));
  assert.ok(attorney.includes("left: clamp(36px, 3vw, 44px) !important;"));
  assert.match(contactDock, /@media \(min-width: 701px\)[\s\S]*?\.site-contact-launcher\s*\{\s*right: clamp\(24px, 2\.5vw, 36px\) !important;/);
});
