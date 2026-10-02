import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";
import { previewEnabled } from "@/lib/preview";

// Pages served by the public preview. Accounts there live in Convex, not Supabase.
const PREVIEW_PUBLIC = [/^\/$/, /^\/demo(\/|$)/, /^\/images\//, /^\/signin$/, /^\/signup$/, /^\/app(\/|$)/, /\.(png|svg|ico|wav|webp|txt|xml|webmanifest)$/];

const PROTECTED = [/^\/home/, /^\/c\//, /^\/start\/(self|family|carer|friend)/, /^\/join/, /^\/notifications/];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  if (previewEnabled) {
    if (path.startsWith("/api/") || !["GET", "HEAD"].includes(request.method)) {
      return NextResponse.json({ error: "Operational requests are disabled in this demonstration." }, {status:403});
    }
    if (path === "/companion") return NextResponse.redirect(new URL("/demo/companion", request.url));
    if (path === "/~offline") return NextResponse.redirect(new URL("/demo/companion", request.url));
    if (path === "/login") return NextResponse.redirect(new URL("/signin", request.url));
    if (path === "/start" || path.startsWith("/start/") || path.startsWith("/join")) return NextResponse.redirect(new URL("/signup", request.url));
    if (path === "/home") return NextResponse.redirect(new URL("/app", request.url));
    if (PREVIEW_PUBLIC.some((re) => re.test(path))) return response;
    return NextResponse.redirect(new URL("/", request.url));
  }
  // These public endpoints previously bypassed the proxy entirely.
  if (path.startsWith("/api/") || path === "/companion" || path.startsWith("/e/")) return response;
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseAnonKey) return response;

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user && PROTECTED.some((re) => re.test(path))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}
