"use client";

import { useEffect } from "react";
import { Spinner } from "@/components/ui";
import { isCompanionDevice } from "@/lib/companion/device";

/** The installed app opens here. A tablet set up as a Companion goes straight to it. */
export function LaunchRedirect() {
  useEffect(() => {
    window.location.replace(isCompanionDevice() ? "/companion" : "/home");
  }, []);
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <Spinner />
    </main>
  );
}
