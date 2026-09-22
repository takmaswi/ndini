import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";
import { PREVIEW_CIRCLE_ID, previewEnabled } from "@/lib/preview";

const PROTECTED = [/^\/home/, /^\/c\//, /^\/start\/(self|family|carer|friend)/, /^\/join/, /^\/notifications/];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  if (previewEnabled) {
    const allowed = new Set(["/", "/login", "/home", "/start", `/c/${PREVIEW_CIRCLE_ID}`, `/c/${PREVIEW_CIRCLE_ID}/dashboard`]);
    return allowed.has(path) ? response : NextResponse.redirect(new URL("/home", request.url));
  }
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
