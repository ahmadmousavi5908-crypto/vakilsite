import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server.js";
import { normalizeIranianMobileNumber } from "../../../lib/contact-channels.mjs";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 6;
const ipBuckets = new Map();

function json(body, status) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    const localDevelopment = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.host.toLowerCase() === host.toLowerCase() && (url.protocol === "https:" || localDevelopment);
  } catch {
    return false;
  }
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function allowIpRequest(ip, now = Date.now()) {
  if (!ip) return true;
  const key = ip.trim().slice(0, 64);
  if (!key) return true;

  let bucket = ipBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
  }
  bucket.count += 1;
  ipBuckets.set(key, bucket);

  if (ipBuckets.size > 1000) {
    for (const [storedIp, storedBucket] of ipBuckets) {
      if (storedBucket.resetAt <= now) ipBuckets.delete(storedIp);
    }
  }
  return bucket.count <= RATE_LIMIT;
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ ok: false, code: "origin" }, 403);

  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ ok: false, code: "content_type" }, 415);

  const clientIp = request.headers.get("cf-connecting-ip");
  if (!allowIpRequest(clientIp)) return json({ ok: false, code: "rate_limited" }, 429);

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json({ ok: false, code: "invalid_body" }, 400);
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return json({ ok: false, code: "body_too_large" }, 413);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, code: "invalid_json" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ ok: false, code: "invalid_body" }, 400);
  }

  const honeypot = cleanText(body.website, 120);
  if (honeypot) return json({ ok: true }, 202);

  const fullName = cleanText(body.fullName, 80);
  const phone = normalizeIranianMobileNumber(body.phone);
  const city = cleanText(body.city, 80);
  const practiceArea = cleanText(body.practiceArea, 120);
  const preferredChannel = ["whatsapp", "bale", "rubika"].includes(body.preferredChannel)
    ? body.preferredChannel
    : "whatsapp";
  const sourcePath = typeof body.sourcePath === "string" && /^\/[A-Za-z0-9._/-]{0,180}$/.test(body.sourcePath)
    ? body.sourcePath
    : "/";
  const startedAt = Number(body.startedAt);
  const elapsed = Date.now() - startedAt;

  if (
    fullName.length < 2 ||
    !phone ||
    practiceArea.length < 2 ||
    body.consent !== true ||
    !Number.isFinite(startedAt) ||
    elapsed < 3000 ||
    elapsed > 60 * 60 * 1000
  ) {
    return json({ ok: false, code: "invalid_request" }, 400);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_consultation_lead", {
    p_full_name: fullName,
    p_phone: phone,
    p_city: city,
    p_practice_area: practiceArea,
    p_source_path: sourcePath,
    p_preferred_channel: preferredChannel,
    p_consent: true,
    p_honeypot: "",
    p_started_at: new Date(startedAt).toISOString(),
  });

  if (error) {
    if (error.message === "rate_limited") return json({ ok: false, code: "rate_limited" }, 429);
    if (error.code === "22023") return json({ ok: false, code: "invalid_request" }, 400);
    return json({ ok: false, code: "unavailable" }, 503);
  }

  return json({ ok: true }, 201);
}
