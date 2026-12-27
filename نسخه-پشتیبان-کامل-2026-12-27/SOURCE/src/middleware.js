// Keep the Edge middleware convention for Cloudflare Workers.
// Next.js 16 proxy.js uses Node.js, which OpenNext does not officially support on Workers.
import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function middleware(request) {
  if (request.nextUrl.hostname.toLowerCase() === "www.vakilahmadmousavi.ir") {
    const canonicalUrl = new URL(request.url);
    canonicalUrl.protocol = "https:";
    canonicalUrl.hostname = "vakilahmadmousavi.ir";
    canonicalUrl.port = "";

    const redirectResponse = NextResponse.redirect(canonicalUrl, 301);
    redirectResponse.headers.set("Cache-Control", "private, no-store");
    redirectResponse.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
    return redirectResponse;
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    {
      source: "/",
      has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
    },
    {
      source: "/:path*",
      has: [{ type: "host", value: "www.vakilahmadmousavi.ir" }],
    },
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/mavis/knowledge-search",
  ],
};
