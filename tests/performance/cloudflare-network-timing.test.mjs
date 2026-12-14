import assert from "node:assert/strict";
import test from "node:test";

import { buildCloudflareNetworkTiming, buildMciNetworkDiagnostic } from "../../src/lib/performance/cloudflare-network-timing.mjs";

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


test("logs privacy-safe network diagnostics only for MCI homepage HTML responses", () => {
  const request = new Request("https://vakilahmadmousavi.ir/?utm_source=test", {
    method: "GET",
    headers: {
      Accept: "text/html",
      Cookie: "session=private-value",
      Authorization: "Bearer private-value",
    },
  });
  Object.defineProperty(request, "cf", {
    value: {
      asn: 197207,
      colo: "ARN",
      country: "IR",
      httpProtocol: "HTTP/3",
      clientTcpRtt: 92.4,
      clientQuicRtt: 18.6,
      edgeL4: { deliveryRate: 245760 },
    },
  });

  const value = buildMciNetworkDiagnostic(
    request,
    new Response("<html></html>", { status: 200 }),
    { setEdgeCacheControl: true },
  );

  assert.deepEqual(JSON.parse(value), {
    asn: 197207,
    colo: "ARN",
    country: "IR",
    protocol: "HTTP/3",
    tcpRttMs: 92,
    quicRttMs: 19,
    deliveryRateBps: 245760,
    responseStatus: 200,
    edgeCachePolicy: "public",
  });
  assert.doesNotMatch(value, /private-value|Cookie|Authorization|utm_source/);
});

test("does not log MCI diagnostics for other networks, assets, or non-HTML requests", () => {
  const createRequest = (url, asn, accept = "text/html") => {
    const request = new Request(url, { headers: { Accept: accept } });
    Object.defineProperty(request, "cf", { value: { asn, colo: "ARN", country: "IR" } });
    return request;
  };

  const response = new Response("<html></html>", { status: 200 });
  assert.equal(buildMciNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/", 44244), response), null);
  assert.equal(buildMciNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/images/lawyer.webp", 197207), response), null);
  assert.equal(buildMciNetworkDiagnostic(createRequest("https://vakilahmadmousavi.ir/", 197207, "image/webp"), response), null);
});
