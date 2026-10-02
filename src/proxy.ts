import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Include care endpoints so the synthetic deployment can block them before execution.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|swe-worker|icons/|samples/|images/|manifest.webmanifest).*)",
  ],
};
