"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { t } from "@/i18n";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      icon={LogOut}
      onClick={async () => {
        await getSupabase().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
    >
      {t("app.signOut")}
    </Button>
  );
}
