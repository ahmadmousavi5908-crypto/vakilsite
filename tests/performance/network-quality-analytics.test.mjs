import assert from "node:assert/strict";
import test from "node:test";

import { parseCloudflareNetworkTiming } from "../../src/lib/performance/network-quality-analytics.mjs";

test("parses safe carrier, edge, protocol, RTT, and delivery-rate metrics", () => {
  assert.deepEqual(
    parseCloudflareNetworkTiming([{
      name: "cfnet",
      description: "asn=197207|proto=HTTP/3|colo=FRA|country=IR|quic=84|rate=245760",
    }]),
    {
      carrier_asn: 197207,
      edge_colo: "FRA",
      transport_protocol: "HTTP/3",
      client_rtt_ms: 84,
      delivery_rate_bps: 245760,
    },
  );
});

test("supports TCP metrics and omits malformed values", () => {
  assert.deepEqual(
    parseCloudflareNetworkTiming([{
      name: "cfnet",
      description: "asn=bad|proto=HTTP/9|colo=FRA%0D%0A|tcp=72|quic=0|rate=-1",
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
