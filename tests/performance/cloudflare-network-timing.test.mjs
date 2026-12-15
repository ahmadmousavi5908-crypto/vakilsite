import assert from "node:assert/strict";
import test from "node:test";

import { buildCloudflareNetworkTiming, buildIranianMobileNetworkDiagnostic } from "../../src/lib/performance/cloudflare-network-timing.mjs";

test("encodes Cloudflare edge and carrier network metadata as a Server-Timing description", () => {
  const value = buildCloudflareNetworkTiming({
    asn: 197207,
    httpProtocol: "HTTP/3",
    asOrganization: 'Mobile "Carrier"; Network',
    colo: "FRA",
    country: "IR",
    clientTcpRtt: 84.4,
    clientQuicRtt: 0,
    edgeL4: { deliveryRate: 245760 },
  });

  assert.equal(
    value,
    'cfnet;desc="asn=197207|proto=HTTP/3|org=Mobile%20%22Carrier%22%3B%20Network|colo=FRA|country=IR|tcp=84|quic=0|rate=245760"',
  );
});

test("omits unavailable or invalid fields without emitting unsafe header characters", () => {
  const value = buildCloudflareNetworkTiming({
    asn: Number.NaN,
    asOrganization: "\r\nInjected: true",
    colo: "FRA\r\n",
    country: "Iran",
    clientTcpRtt: -1,
    clientQuicRtt: Number.POSITIVE_INFINITY,
  });

  assert.equal(value, null);
});

test("returns null when Cloudflare network metadata is unavailable", () => {
  assert.equal(buildCloudflareNetworkTiming(null), null);
  assert.equal(buildCloudflareNetworkTiming({}), null);
});


test("logs privacy-safe network diagnostics for MCI and Irancell homepage HTML responses", () => {
  const createRequest = (asn, { protocol = "HTTP/2", tcpRtt = 207.4, quicRtt = 0, cookie = "session=private-value" } = {}) => {
    const request = new Request("https://vakilahmadmousavi.ir/?utm_source=test", {
      method: "GET",
      headers: {
        Accept: "text/html",
        Cookie: cookie,
        Authorization: "Bearer private-value",
      },
    });
    Object.defineProperty(request, "cf", {
      value: {
        asn,
        colo: "FRA",
        country: "IR",
        httpProtocol: protocol,
        clientTcpRtt: tcpRtt,
        clientQuicRtt: quicRtt,
        edgeL4: { deliveryRate: 11066 },
      },
    });
    return request;
  };

  const response = new Response("<html></html>", { status: 200 });
  const mci = buildIranianMobileNetworkDiagnostic(createRequest(197207), response, { setEdgeCacheControl: true });
  assert.deepEqual(JSON.parse(mci), {
    asn: 197207,
    carrier: "MCI",
    colo: "FRA",
    country: "IR",
    protocol: "HTTP/2",
    tcpRttMs: 207,
    quicRttMs: 0,
    deliveryRateBps: 11066,
    responseStatus: 200,
    edgeCachePolicy: "public",
    cloudflareBotCookiePresent: false,
  });

  const irancell = buildIranianMobileNetworkDiagnostic(createRequest(44244, { protocol: "HTTP/3", tcpRtt: null, quicRtt: 18.6, cookie: "__cf_bm=encrypted-bot-score" }), response, { setEdgeCacheControl: true });
  assert.deepEqual(JSON.parse(irancell), {
    asn: 44244,
    carrier: "IRANCELL",
    colo: "FRA",
    country: "IR",
    protocol: "HTTP/3",
    tcpRttMs: null,
    quicRttMs: 19,
    deliveryRateBps: 11066,
    responseStatus: 200,
    edgeCachePolicy: "public",
    cloudflareBotCookiePresent: true,
  });

  assert.doesNotMatch(mci, /private-value|Cookie|Authorization|utm_source/);
  assert.doesNotMatch(irancell, /private-value|Cookie|Authorization|utm_source/);
});

test("does not log diagnostics for untracked networks, assets, or non-HTML requests", () => {
  const createRequest = (url, asn, accept = "text/html") => {
    const request = new Request(url, { headers: { Accept: accept } });
    Object.defineProperty(request, "cf", { value: { asn, colo: "FRA", country: "IR" } });
    return request;
  };

  const response = new Response("<html></html>", { status: 200 });
  assert.equal(buildIranianMobileNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/", 58224), response), null);
  assert.equal(buildIranianMobileNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/", 99999), response), null);
  assert.equal(buildIranianMobileNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/images/lawyer.webp", 197207), response), null);
  assert.equal(buildIranianMobileNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/", 197207, "image/webp"), response), null);
});
