import "server-only";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { Flags, Membership, Module, Role } from "@/lib/permissions";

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
