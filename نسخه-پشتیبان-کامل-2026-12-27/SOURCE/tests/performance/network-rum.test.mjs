import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  buildIranianMobileRumDiagnostic,
  handleIranianMobileRumRequest,
  sanitizePerformanceRumPayload,
  stripPerformanceDiagnosticParam,
} from "../../src/lib/performance/network-rum.mjs";

const payload = {
  v: 1,
  pageType: "home",
  metrics: {
    lcpMs: 2842,
    fcpMs: 1024,
    ttfbMs: 550,
    documentResponseEndMs: 4200,
    documentDomContentLoadedMs: 3400,
    documentLoadEventMs: 4600,
    documentTransferBytes: 187247,
    documentDecodedBytes: 182000,
    resourceCount: 34,
    resourceErrorCount: 2,
    dnsMs: 30,
    connectMs: 70,
    tlsMs: 40,
    inpMs: 150,
    cls: 0.02,
    lcpResourceLoadDelayMs: 62,
    lcpResourceDurationMs: 1510,
    lcpElementRenderDelayMs: 620,
    lcpTransferBytes: 34500,
    contactDataRequestMs: 900,
    contactDataTtfbMs: 800,
    contactDataDownloadMs: 80,
    contactDataTransferBytes: 1024,
    contactDataResponseStatus: 200,
    lcpElement: "IMG",
    lcpResourceType: "image",
    cloudflareChallengeScriptCount: 2,
    cloudflareChallengeScriptResourceMs: 1275,
    cloudflareChallengeScriptBytes: 25133,
    cloudflareChallengeScriptStartMs: 2360,
    cloudflareChallengeScriptEndMs: 3636,
    longTaskCount: 2,
    longTaskTotalMs: 734,
    longTaskMaxMs: 659,
    challengeScriptUrl: "https://vakilahmadmousavi.ir/cdn-cgi/challenge-platform/scripts/precursor/main.js",
    secret: "must-not-be-logged",
  },
  slowResources: [
    { host: "self", path: "/images/lawyer.avif", type: "img", durationMs: 1510, transferBytes: 34500, status: 200 },
    { host: "self", path: "/api/social-links", type: "fetch", durationMs: 900, transferBytes: 1024, status: 200 },
    { host: "self", path: "/_next/static/chunks/failed-widget.js", type: "script", durationMs: 100, transferBytes: 0, status: 503 },
    { host: "evil.example", path: null, type: "script", durationMs: 1200, transferBytes: 900, status: 200 },
    { host: "self", path: "/api/private?token=secret", type: "fetch", durationMs: 800, transferBytes: 100, status: 200 },
  ],
  network: {
    carrier_asn: 197207,
    edge_colo: "FRA",
    transport_protocol: "HTTP/2",
    client_rtt_ms: 207,
    delivery_rate_bytes_per_second: 11066,
    fullUrl: "https://vakilahmadmousavi.ir/?private=value",
  },
};

test("collects privacy-safe RUM only for recognized Iranian mobile carriers and never sends cookies", () => {
  const component = readFileSync(new URL("../../src/components/GoogleAnalytics.jsx", import.meta.url), "utf8");
  const analytics = readFileSync(new URL("../../src/lib/performance/network-quality-analytics.mjs", import.meta.url), "utf8");

  assert.doesNotMatch(component, /^import .*network-quality-analytics/m);
  assert.doesNotMatch(component, /perfdiag/);
  assert.ok(component.includes("getIranianMobileCarrierName"));
  assert.ok(component.includes("parseCloudflareNetworkTiming"));
  assert.ok(component.includes("window.requestIdleCallback(start, { timeout: 2000 })"));
  assert.ok(component.includes('import("../lib/performance/network-quality-analytics.mjs")'));
  assert.ok(analytics.includes("getIranianMobileCarrierName"));
  assert.ok(analytics.includes('credentials: "omit"'));
  assert.doesNotMatch(analytics, /perfdiag/);
});

test("removes only the opt-in diagnostic query from the cache request", () => {
  const request = new Request(
    "https://vakilahmadmousavi.ir/?perfdiag=1&service=property&from=%2Fservices%2Fproperty-law",
    { method: "GET", headers: { Accept: "text/html" } },
  );
  const cacheRequest = stripPerformanceDiagnosticParam(request);

  assert.equal(new URL(cacheRequest.url).searchParams.has("perfdiag"), false);
  assert.equal(new URL(cacheRequest.url).searchParams.get("service"), "property");
  assert.equal(new URL(cacheRequest.url).searchParams.get("from"), "/services/property-law");
  assert.equal(new URL(request.url).searchParams.get("perfdiag"), "1");
});

test("sanitizes browser performance metrics and drops unexpected payload fields", () => {
  assert.deepEqual(sanitizePerformanceRumPayload(payload), {
    pageType: "home",
    metrics: {
      lcpMs: 2842,
      fcpMs: 1024,
      ttfbMs: 550,
      documentResponseEndMs: 4200,
      documentDomContentLoadedMs: 3400,
      documentLoadEventMs: 4600,
      documentTransferBytes: 187247,
      documentDecodedBytes: 182000,
      resourceCount: 34,
      resourceErrorCount: 2,
      dnsMs: 30,
      connectMs: 70,
      tlsMs: 40,
      inpMs: 150,
      cls: 0.02,
      lcpResourceLoadDelayMs: 62,
      lcpResourceDurationMs: 1510,
      lcpElementRenderDelayMs: 620,
      lcpTransferBytes: 34500,
      contactDataRequestMs: 900,
      contactDataTtfbMs: 800,
      contactDataDownloadMs: 80,
      contactDataTransferBytes: 1024,
      contactDataResponseStatus: 200,
      lcpElement: "IMG",
      lcpResourceType: "image",
      cloudflareChallengeScriptCount: 2,
      cloudflareChallengeScriptResourceMs: 1275,
      cloudflareChallengeScriptBytes: 25133,
      cloudflareChallengeScriptStartMs: 2360,
      cloudflareChallengeScriptEndMs: 3636,
      longTaskCount: 2,
      longTaskTotalMs: 734,
      longTaskMaxMs: 659,
    },
    slowResources: [
      { host: "self", path: "/images/lawyer.avif", type: "img", durationMs: 1510, transferBytes: 34500, status: 200 },
      { host: "self", path: "/api/social-links", type: "fetch", durationMs: 900, transferBytes: 1024, status: 200 },
      { host: "self", path: "/_next/static/chunks/failed-widget.js", type: "script", durationMs: 100, transferBytes: 0, status: 503 },
    ],
    pageNetwork: {
      asn: 197207,
      colo: "FRA",
      protocol: "HTTP/2",
      rttMs: 207,
      deliveryRateBytesPerSecond: 11066,
    },
  });
});

test("accepts legacy browser network payloads and normalizes delivery rate units", () => {
  const legacyPayload = structuredClone(payload);
  legacyPayload.network.delivery_rate_bps = legacyPayload.network.delivery_rate_bytes_per_second;
  delete legacyPayload.network.delivery_rate_bytes_per_second;

  const sanitized = sanitizePerformanceRumPayload(legacyPayload);
  assert.equal(sanitized.pageNetwork.deliveryRateBytesPerSecond, 11066);
});

test("builds carrier-specific RUM logs from trusted edge ASN and sanitized browser metrics", () => {
  const diagnostic = buildIranianMobileRumDiagnostic({
    asn: 197207,
    country: "IR",
    colo: "FRA",
    httpProtocol: "HTTP/2",
    clientTcpRtt: 207,
    clientQuicRtt: 0,
    edgeL4: { deliveryRate: 11066 },
  }, payload);

  const parsed = JSON.parse(diagnostic);
  assert.equal(parsed.carrier, "MCI");
  assert.equal(parsed.asn, 197207);
  assert.equal(parsed.pageAsnMatches, true);
  assert.equal(parsed.slowResources.length, 3);
  assert.equal(parsed.slowResources[0].path, "/images/lawyer.avif");
  assert.equal(parsed.lcpMs, 2842);
  assert.equal(parsed.lcpTransferBytes, 34500);
  assert.equal(parsed.lcpElementRenderDelayMs, 620);
  assert.equal(parsed.cloudflareChallengeScriptCount, 2);
  assert.ok(parsed.cloudflareChallengeScriptStartMs < parsed.lcpMs);
  assert.ok(parsed.cloudflareChallengeScriptEndMs > parsed.lcpMs);
  assert.equal(parsed.pageNetwork.rttMs, 207);
  assert.equal(parsed.beaconDeliveryRateBytesPerSecond, 11066);
  assert.doesNotMatch(diagnostic, /must-not-be-logged|private=value|fullUrl|secret|challengeScriptUrl|cdn-cgi/);

  const irancell = JSON.parse(buildIranianMobileRumDiagnostic({
    asn: 44244,
    country: "IR",
    colo: "ARN",
    httpProtocol: "HTTP/3",
    clientQuicRtt: 48,
    edgeL4: { deliveryRate: 245760 },
  }, payload));
  assert.equal(irancell.carrier, "IRANCELL");
  assert.equal(irancell.asn, 44244);

  const mcciSecondaryAsn = JSON.parse(buildIranianMobileRumDiagnostic({
    asn: 43358,
    country: "IR",
    colo: "FRA",
    httpProtocol: "HTTP/2",
    clientTcpRtt: 180,
    edgeL4: { deliveryRate: 32768 },
  }, payload));
  assert.equal(mcciSecondaryAsn.carrier, "MCI");
  assert.equal(mcciSecondaryAsn.asn, 43358);
});

test("does not log unknown carriers, non-Iran requests, or invalid RUM payloads", () => {
  const cf = { asn: 197207, country: "IR", colo: "FRA" };
  assert.equal(buildIranianMobileRumDiagnostic({ ...cf, asn: 58224 }, payload), null);
  assert.equal(buildIranianMobileRumDiagnostic({ ...cf, country: "DE" }, payload), null);
  assert.equal(buildIranianMobileRumDiagnostic(cf, { ...payload, pageType: "article" }), null);
  assert.equal(buildIranianMobileRumDiagnostic(cf, { ...payload, metrics: {} }), null);
  assert.equal(buildIranianMobileRumDiagnostic(cf, { ...payload, v: 2 }), null);
});

test("keeps the RUM endpoint private and rejects unsupported methods and content types", async () => {
  const getResponse = await handleIranianMobileRumRequest(
    new Request("https://vakilahmadmousavi.ir/_edge/rum", { method: "GET" }),
  );
  assert.equal(getResponse.status, 405);
  assert.equal(getResponse.headers.get("Cache-Control"), "private, no-store");

  const wrongOrigin = await handleIranianMobileRumRequest(
    new Request("https://vakilahmadmousavi.ir/_edge/rum", {
      method: "POST",
      headers: { Origin: "https://example.com", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
  assert.equal(wrongOrigin.status, 204);

  const wrongType = await handleIranianMobileRumRequest(
    new Request("https://vakilahmadmousavi.ir/_edge/rum", {
      method: "POST",
      headers: { Origin: "https://vakilahmadmousavi.ir", "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
    }),
  );
  assert.equal(wrongType.status, 415);

  const oversized = await handleIranianMobileRumRequest(
    new Request("https://vakilahmadmousavi.ir/_edge/rum", {
      method: "POST",
      headers: { Origin: "https://vakilahmadmousavi.ir", "Content-Type": "application/json" },
      body: JSON.stringify({ value: "x".repeat(5000) }),
    }),
  );
  assert.equal(oversized.status, 413);
});

test("logs compact, separately queryable RUM records for a valid Iranian mobile beacon", async () => {
  const request = new Request("https://vakilahmadmousavi.ir/_edge/rum", {
    method: "POST",
    headers: { Origin: "https://vakilahmadmousavi.ir", "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  Object.defineProperty(request, "cf", {
    value: {
      asn: 197207,
      country: "IR",
      colo: "FRA",
      httpProtocol: "HTTP/2",
      clientTcpRtt: 207,
      edgeL4: { deliveryRate: 11066 },
    },
  });

  const originalInfo = console.info;
  const loggedCalls = [];
  console.info = (...args) => { loggedCalls.push(args); };
  try {
    const response = await handleIranianMobileRumRequest(request);
    assert.equal(response.status, 204);
    const logs = new Map(loggedCalls.map(([label, json]) => [label, JSON.parse(json)]));
    assert.deepEqual([...logs.keys()].sort(), [
      "[IR_MOBILE_RUM]",
      "[IR_MOBILE_RUM_CHALLENGE]",
      "[IR_MOBILE_RUM_DOCUMENT]",
      "[IR_MOBILE_RUM_LCP]",
      "[IR_MOBILE_RUM_NETWORK]",
      "[IR_MOBILE_RUM_RESOURCES]",
    ].sort());
    assert.equal(logs.get("[IR_MOBILE_RUM]").carrier, "MCI");
    assert.equal(logs.get("[IR_MOBILE_RUM]").lcpMs, 2842);
    assert.equal(logs.get("[IR_MOBILE_RUM_NETWORK]").beaconTcpRttMs, 207);
    assert.equal(logs.get("[IR_MOBILE_RUM_NETWORK]").pageNetwork.rttMs, 207);
    assert.equal(logs.get("[IR_MOBILE_RUM_DOCUMENT]").documentResponseEndMs, 4200);
    assert.equal(logs.get("[IR_MOBILE_RUM_DOCUMENT]").resourceErrorCount, 2);
    assert.equal(logs.get("[IR_MOBILE_RUM_LCP]").lcpResourceDurationMs, 1510);
    assert.equal(logs.get("[IR_MOBILE_RUM_LCP]").lcpElementRenderDelayMs, 620);
    assert.equal(logs.get("[IR_MOBILE_RUM_CHALLENGE]").cloudflareChallengeScriptCount, 2);
    assert.equal(logs.get("[IR_MOBILE_RUM_CHALLENGE]").longTaskMaxMs, 659);
    assert.equal(logs.get("[IR_MOBILE_RUM]").longTaskMaxMs, 659);
    assert.equal(logs.get("[IR_MOBILE_RUM_RESOURCES]").slowResources.length, 3);
    assert.equal(logs.get("[IR_MOBILE_RUM_RESOURCES]").slowResources[0].durationMs, 1510);
    assert.doesNotMatch(JSON.stringify(loggedCalls), /private=value|must-not-be-logged|cdn-cgi|challengeScriptUrl/);
    assert.ok(loggedCalls.every(([, json]) => json.length < 1600));
  } finally {
    console.info = originalInfo;
  }
});
