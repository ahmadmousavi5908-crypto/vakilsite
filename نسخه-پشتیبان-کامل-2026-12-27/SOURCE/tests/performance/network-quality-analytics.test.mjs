import assert from "node:assert/strict";
import test from "node:test";

import { buildBrowserPerformancePayload, parseCloudflareNetworkTiming } from "../../src/lib/performance/network-quality-analytics.mjs";

test("parses safe carrier, edge, protocol, RTT, and delivery-rate metrics", () => {
  assert.deepEqual(
    parseCloudflareNetworkTiming([{
      name: "cfnet",
      description: "asn=197207|proto=HTTP/3|colo=FRA|country=IR|quic=84|rateBytesPerSecond=245760",
    }]),
    {
      carrier_asn: 197207,
      edge_colo: "FRA",
      transport_protocol: "HTTP/3",
      client_rtt_ms: 84,
      delivery_rate_bytes_per_second: 245760,
    },
  );
});

test("accepts legacy rate metadata while exposing the corrected byte-per-second field", () => {
  assert.deepEqual(
    parseCloudflareNetworkTiming([{
      name: "cfnet",
      description: "asn=197207|proto=HTTP/2|colo=FRA|tcp=126|rate=30798",
    }]),
    {
      carrier_asn: 197207,
      edge_colo: "FRA",
      transport_protocol: "HTTP/2",
      client_rtt_ms: 126,
      delivery_rate_bytes_per_second: 30798,
    },
  );
});

test("supports TCP metrics and omits malformed values", () => {
  assert.deepEqual(
    parseCloudflareNetworkTiming([{
      name: "cfnet",
      description: "asn=bad|proto=HTTP/9|colo=FRA%0D%0A|tcp=72|quic=0|rateBytesPerSecond=-1",
    }]),
    { client_rtt_ms: 72 },
  );
});

test("ignores missing, malformed, and unrelated Server-Timing entries", () => {
  assert.equal(parseCloudflareNetworkTiming(null), null);
  assert.equal(parseCloudflareNetworkTiming([]), null);
  assert.equal(parseCloudflareNetworkTiming([{ name: "cfnet", description: "asn=999999999999999999999" }]), null);
  assert.equal(parseCloudflareNetworkTiming([{ name: "other", description: "asn=197207" }]), null);
});


test("builds privacy-safe LCP, TTFB, connection, and resource timing snapshots", () => {
  const payload = buildBrowserPerformancePayload({
    navigationEntry: {
      name: "https://vakilahmadmousavi.ir/",
      requestStart: 100,
      responseStart: 650,
      responseEnd: 4300,
      domContentLoadedEventEnd: 3500,
      loadEventEnd: 4500,
      transferSize: 187247,
      decodedBodySize: 182000,
      domainLookupStart: 20,
      domainLookupEnd: 50,
      connectStart: 50,
      connectEnd: 120,
      secureConnectionStart: 80,
      serverTiming: [{
        name: "cfnet",
        description: "asn=197207|proto=HTTP/2|colo=FRA|tcp=207|rateBytesPerSecond=11066",
      }],
    },
    lcpEntry: {
      startTime: 2842,
      url: "https://vakilahmadmousavi.ir/images/lawyer.avif?token=secret",
      element: { tagName: "IMG" },
    },
    paintEntries: [{ name: "first-contentful-paint", startTime: 1024 }],
    layoutShiftEntries: [
      { value: 0.02, startTime: 100, hadRecentInput: false },
      { value: 0.01, startTime: 900, hadRecentInput: false },
      { value: 0.5, startTime: 1000, hadRecentInput: true },
      { value: 0.04, startTime: 6000, hadRecentInput: false },
    ],
    eventEntries: [
      { interactionId: 1, duration: 150 },
      { interactionId: 0, duration: 80 },
    ],
    longTaskEntries: [
      { duration: 659 },
      { duration: 75 },
      { duration: 30 },
    ],
    resourceEntries: [{
      name: "https://vakilahmadmousavi.ir/images/lawyer.avif?token=secret",
      initiatorType: "img",
      startTime: 712,
      responseEnd: 2222,
      duration: 1510,
      transferSize: 34500,
    }, {
      name: "https://vakilahmadmousavi.ir/api/social-links",
      initiatorType: "fetch",
      startTime: 300,
      requestStart: 320,
      responseStart: 1120,
      responseEnd: 1200,
      duration: 900,
      transferSize: 1024,
      responseStatus: 200,
    }, {
      name: "https://vakilahmadmousavi.ir/cdn-cgi/challenge-platform/scripts/precursor/main.js?ray=redacted",
      startTime: 2360,
      responseEnd: 2942,
      duration: 582,
      transferSize: 270,
    }, {
      name: "https://vakilahmadmousavi.ir/cdn-cgi/challenge-platform/h/b/scripts/precursor/main.js?ray=redacted",
      startTime: 2943,
      responseEnd: 3636,
      duration: 693,
      transferSize: 24863,
    }, {
      name: "https://vakilahmadmousavi.ir/_next/static/chunks/failed-widget.js",
      initiatorType: "script",
      startTime: 3100,
      responseEnd: 3200,
      duration: 100,
      transferSize: 0,
      responseStatus: 503,
    }],
  });

  assert.deepEqual(payload, {
    v: 1,
    pageType: "home",
    metrics: {
      lcpMs: 2842,
      fcpMs: 1024,
      ttfbMs: 550,
      documentResponseEndMs: 4300,
      documentDomContentLoadedMs: 3500,
      documentLoadEventMs: 4500,
      documentTransferBytes: 187247,
      documentDecodedBytes: 182000,
      resourceCount: 5,
      resourceErrorCount: 1,
      dnsMs: 30,
      connectMs: 70,
      tlsMs: 40,
      inpMs: 150,
      cls: 0.04,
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
      { host: "self", path: "/images/lawyer.avif", type: "img", durationMs: 1510, transferBytes: 34500, status: null },
      { host: "self", path: "/api/social-links", type: "fetch", durationMs: 900, transferBytes: 1024, status: 200 },
      { host: "self", path: "/_next/static/chunks/failed-widget.js", type: "script", durationMs: 100, transferBytes: 0, status: 503 },
    ],
    network: {
      carrier_asn: 197207,
      edge_colo: "FRA",
      transport_protocol: "HTTP/2",
      client_rtt_ms: 207,
      delivery_rate_bytes_per_second: 11066,
    },
  });
  assert.doesNotMatch(JSON.stringify(payload), /https?:\/\/|token=secret|vakilahmadmousavi\.ir/);
  assert.equal(payload.slowResources[0].path, "/images/lawyer.avif");
});
