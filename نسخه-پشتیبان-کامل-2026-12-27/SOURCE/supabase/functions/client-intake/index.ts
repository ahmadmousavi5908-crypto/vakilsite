import { createClient } from "npm:@supabase/supabase-js@2.118.0";
import { validateClientIntake } from "./_shared/client-intake.mjs";

const ALLOWED_ORIGIN = "https://vakilahmadmousavi.ir";
const MAX_BODY_BYTES = 2048;

function jsonResponse(body, status, origin, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    ...extraHeaders,
  };
  if (origin === ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "apikey, content-type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function readBodyWithinLimit(request) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) throw new RangeError("BODY_TOO_LARGE");

  const reader = request.body?.getReader();
  if (!reader) return "{}";

  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RangeError("BODY_TOO_LARGE");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function hashIp(ipAddress) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(ipAddress),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim()
    || request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "";
  return candidate.length <= 64 && candidate.length >= 3 ? candidate : "";
}

let cachedSupabaseAdmin = null;

function getSupabaseAdmin() {
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  let secretKey = "";
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    if (typeof keys.default === "string") secretKey = keys.default;
  } catch {
    // Fall back to the legacy server-only variable while projects migrate API keys.
  }
  secretKey ||= Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

  if (!supabaseUrl || !secretKey) return null;
  cachedSupabaseAdmin = createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  return cachedSupabaseAdmin;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") || "";

  if (request.method === "OPTIONS") {
    return origin === ALLOWED_ORIGIN
      ? new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "apikey, content-type",
            "Access-Control-Max-Age": "600",
            "Cache-Control": "no-store",
            "Vary": "Origin",
          },
        })
      : jsonResponse({ error: "origin_not_allowed" }, 403, origin);
  }

  if (origin !== ALLOWED_ORIGIN) {
    return jsonResponse({ error: "origin_not_allowed" }, 403, origin);
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405, origin, { Allow: "POST, OPTIONS" });
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) {
    return jsonResponse({ error: "unsupported_media_type" }, 415, origin);
  }

  let rawBody;
  try {
    rawBody = await readBodyWithinLimit(request);
  } catch (error) {
    return jsonResponse(
      { error: error instanceof RangeError ? "payload_too_large" : "invalid_request" },
      error instanceof RangeError ? 413 : 400,
      origin,
    );
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400, origin);
  }

  const validation = validateClientIntake(payload);
  if (!validation.ok) {
    return jsonResponse({ error: "invalid_intake", code: validation.code }, 400, origin);
  }
  if (validation.honeypot) {
    return jsonResponse({ accepted: true, recorded: false }, 202, origin);
  }

  const clientIp = getClientIp(request);
  const supabaseAdmin = getSupabaseAdmin();
  if (!clientIp || !supabaseAdmin) {
    return jsonResponse({ error: "intake_temporarily_unavailable" }, 503, origin);
  }

  try {
    const ipHash = await hashIp(clientIp);
    const { data, error } = await supabaseAdmin.rpc("submit_public_client_intake", {
      p_name: validation.data.name,
      p_phone: validation.data.phone,
      p_legal_area: validation.data.legalArea,
      p_city: validation.data.city,
      p_consent: validation.data.consent,
      p_consent_version: validation.data.consentVersion,
      p_ip_hash: ipHash,
    });

    if (error) {
      return jsonResponse({ error: "intake_temporarily_unavailable" }, 503, origin);
    }

    if (data?.accepted === false) {
      const retryAfter = Math.max(1, Math.min(Number(data.retry_after_seconds) || 900, 900));
      return jsonResponse(
        { error: "rate_limited" },
        429,
        origin,
        { "Retry-After": String(retryAfter) },
      );
    }

    return jsonResponse({ accepted: true, recorded: true }, 201, origin);
  } catch {
    return jsonResponse({ error: "intake_temporarily_unavailable" }, 503, origin);
  }
});
