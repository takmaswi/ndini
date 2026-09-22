import "server-only";
import { notFound, redirect } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { api } from "@convex/_generated/api";
import { getUser } from "@/lib/supabase/server";
import { SETUP_SECTIONS, type Flags, type Membership, type Module, type Role } from "@/lib/permissions";
import { isPreviewCircle } from "@/lib/preview";

export type CircleInfo = {
  id: string;
  name: string;
  timezone: string;
  setup_progress: Record<string, "done" | "skipped">;
  setup_path: string;
  ai_cap_usd: number | null;
};

export type PersonInfo = {
  id: string;
  full_name: string;
  preferred_name: string | null;
};

export type CircleContextValue = {
  userId: string;
  circle: CircleInfo;
  member: Membership & { id: string; display_name: string | null };
  person: PersonInfo | null;
  flags: Flags;
  hasLead: boolean;
};

export async function loadCircle(circleId: string): Promise<CircleContextValue> {
  if (isPreviewCircle(circleId)) {
    const demo = await fetchQuery(api.demo.get, {});
    if (!demo) notFound();
    return {
      userId: "preview",
      circle: {
        id: circleId,
        name: demo.name,
        timezone: demo.timezone,
        setup_path: demo.setupPath,
        setup_progress: Object.fromEntries(SETUP_SECTIONS.map((section) => [section, "done"])),
        ai_cap_usd: null,
      },
      member: { id: "preview", role: "lead", health_access: true, can_manage: true, display_name: "Demo carer" },
      person: { id: "preview", full_name: demo.personName, preferred_name: demo.preferredName },
      flags: { companion: false, memory_inbox: false, medicines: false },
      hasLead: true,
    };
  }
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/c/${circleId}/dashboard`);
  if (!/^[0-9a-f-]{36}$/i.test(circleId)) notFound();

  const [circleRes, memberRes, personRes, flagsRes, leadsRes] = await Promise.all([
    supabase.from("circles").select("id, name, timezone, setup_progress, setup_path, ai_cap_usd").eq("id", circleId).maybeSingle(),
    supabase.from("circle_members").select("id, role, health_access, can_manage, display_name").eq("circle_id", circleId).eq("user_id", user.id).maybeSingle(),
    supabase.from("persons").select("id, full_name, preferred_name").eq("circle_id", circleId).maybeSingle(),
    supabase.from("feature_flags").select("module, enabled").eq("circle_id", circleId),
    supabase.from("circle_members").select("id", { count: "exact", head: true }).eq("circle_id", circleId).eq("role", "lead"),
  ]);

  if (!circleRes.data || !memberRes.data) notFound();

  const flags: Flags = {};
  for (const row of flagsRes.data ?? []) flags[row.module as Module] = row.enabled;

  return {
    userId: user.id,
    circle: {
      ...circleRes.data,
      setup_progress: (circleRes.data.setup_progress ?? {}) as CircleInfo["setup_progress"],
      ai_cap_usd: circleRes.data.ai_cap_usd === null ? null : Number(circleRes.data.ai_cap_usd),
    },
    member: { ...memberRes.data, role: memberRes.data.role as Role },
    person: personRes.data,
    flags,
    hasLead: (leadsRes.count ?? 0) > 0,
  };
}
