import { NextResponse } from "next/server";
import { createPublicClient } from "../../../lib/supabase/public";
import { createStaleWhileRevalidateLoader } from "../../../lib/cache/stale-while-revalidate.mjs";
import { buildPublicContactChannels } from "../../../lib/contact-channels.mjs";

export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "public, max-age=30, stale-while-revalidate=300",
  "Cloudflare-CDN-Cache-Control": "public, max-age=120, stale-while-revalidate=300",
};

async function loadPublicSocialLinks() {
  const supabase = createPublicClient();
  const timeoutSignal = AbortSignal.timeout(1_200);
  const [linksResult, officeResult] = await Promise.all([
    supabase.from("social_links").select("id,platform,label,url,link_type,sort_order,is_active")
      .eq("is_active", true).order("link_type", { ascending: true }).order("sort_order", { ascending: true })
      .abortSignal(timeoutSignal),
    supabase.from("site_settings").select("phone").eq("setting_key", "office_location").abortSignal(timeoutSignal).maybeSingle(),
  ]);
  if (linksResult.error) throw linksResult.error;
  const links = Array.isArray(linksResult.data) ? linksResult.data : [];
  const channels = buildPublicContactChannels({ phone: officeResult.error ? null : officeResult.data?.phone, links });
  return { links, channels };
}

const getCachedPublicSocialLinks = createStaleWhileRevalidateLoader(loadPublicSocialLinks, {
  ttlMs: 30_000,
  retryMs: 5_000,
});

export async function GET() {
  try {
    const links = await getCachedPublicSocialLinks();
    return NextResponse.json(links, { headers: responseHeaders });
  } catch {
    return NextResponse.json({ links: [], channels: [] }, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
