import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip static files, the service worker, the Companion shell (works offline) and public emergency pages.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|swe-worker|icons/|samples/|manifest.webmanifest|~offline|companion|e/|api/).*)",
  ],
};
