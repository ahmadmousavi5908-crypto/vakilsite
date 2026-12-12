import assert from "node:assert/strict";
import test from "node:test";

import { buildCloudflareNetworkTiming } from "../../src/lib/performance/cloudflare-network-timing.mjs";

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
