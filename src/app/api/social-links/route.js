import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { buildPublicContactChannels } from "../../../lib/contact-channels.mjs";

export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "private, no-store",
};

async function loadPublicSocialLinks() {
  const supabase = await createClient();
  const [linksResult, officeResult] = await Promise.all([
    supabase.from("social_links").select("id,platform,label,url,link_type,sort_order,is_active")
      .eq("is_active", true).order("link_type", { ascending: true }).order("sort_order", { ascending: true }),
    supabase.from("site_settings").select("phone").eq("setting_key", "office_location")
      .eq("is_location_public", true).maybeSingle(),
  ]);
  if (linksResult.error) throw linksResult.error;
  const links = Array.isArray(linksResult.data) ? linksResult.data : [];
  const channels = buildPublicContactChannels({ phone: officeResult.error ? null : officeResult.data?.phone, links });
  return { links, channels };
}

export async function GET() {
  try {
    const links = await loadPublicSocialLinks();
    return NextResponse.json(links, { headers: responseHeaders });
  } catch {
    return NextResponse.json({ links: [], channels: [] }, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
