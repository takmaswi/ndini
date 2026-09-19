// Mirrors the database rules so the interface only shows what a role can use.
// The database (RLS) is the real guard; this is for a clean interface.

export type Role = "lead" | "family" | "carer" | "friend" | "clinician";

export type Membership = {
  role: Role;
  health_access: boolean;
  can_manage: boolean;
};

export const MODULES = [
  "companion",
  "memory_inbox",
  "schedule",
  "medicines",
  "diary",
  "doctor_summary",
  "weekly_update",
  "wellbeing",
  "guidance",
  "safety",
  "ai",
] as const;
export type Module = (typeof MODULES)[number];

export type Permissions = {
  isLead: boolean;
  manage: boolean;
  seeHealth: boolean;
  writeHealth: boolean;
  editMedicines: boolean;
  seeCare: boolean;
  logCare: boolean;
  seeSafety: boolean;
  editEmergency: boolean;
  addMemories: boolean;
  readOnly: boolean;
};

export function permissionsFor(m: Membership): Permissions {
  const { role } = m;
  const isLead = role === "lead";
  const manage = isLead || (m.can_manage && role !== "clinician");
  const seeHealth = role === "lead" || role === "family" || role === "clinician" || (role === "carer" && m.health_access);
  const writeHealth = role === "lead" || role === "family" || (role === "carer" && m.health_access);
  return {
    isLead,
    manage,
    seeHealth,
    writeHealth,
    editMedicines: role === "lead" || role === "family",
    seeCare: role !== "friend",
    logCare: role === "lead" || role === "family" || role === "carer",
    seeSafety: role === "lead" || role === "family" || role === "carer",
    editEmergency: role === "lead" || role === "family",
    addMemories: role !== "clinician",
    readOnly: role === "clinician",
  };
}

export type Flags = Partial<Record<Module, boolean>>;

export function isOn(flags: Flags, module: Module): boolean {
  return flags[module] !== false;
}

export type NavKey =
  | "dashboard"
  | "profile"
  | "inbox"
  | "companion"
  | "schedule"
  | "medicines"
  | "diary"
  | "doctor"
  | "weekly"
  | "wellbeing"
  | "guidance"
  | "contacts"
  | "safety"
  | "members"
  | "settings"
  | "audit"
  | "transcripts";

/** Which workspace sections a member can open, given the circle's feature flags. */
export function visibleNav(m: Membership, flags: Flags): NavKey[] {
  const p = permissionsFor(m);
  const items: Array<[NavKey, boolean]> = [
    ["dashboard", true],
    ["profile", true],
    ["inbox", isOn(flags, "memory_inbox") && p.addMemories],
    ["companion", isOn(flags, "companion") && p.manage],
    ["schedule", isOn(flags, "schedule") && p.seeCare],
    ["medicines", isOn(flags, "medicines") && p.seeHealth],
    ["diary", isOn(flags, "diary") && p.seeCare],
    ["doctor", isOn(flags, "doctor_summary") && p.seeHealth],
    ["weekly", isOn(flags, "weekly_update") && p.seeHealth],
    ["wellbeing", isOn(flags, "wellbeing") && m.role !== "clinician"],
    ["guidance", isOn(flags, "guidance")],
    ["contacts", true],
    ["safety", isOn(flags, "safety") && p.seeSafety],
    ["members", true],
    ["settings", true],
    ["audit", p.isLead],
    ["transcripts", p.isLead && isOn(flags, "ai")],
  ];
  return items.filter(([, show]) => show).map(([key]) => key);
}

export const SETUP_SECTIONS = ["identity", "people", "chapters", "likes", "routine", "moods", "health", "emergency", "companion"] as const;
export type SetupSection = (typeof SETUP_SECTIONS)[number];

/** Health, medicines and emergency sections are hidden from carers until a Lead approves. */
export function setupSectionsFor(m: Membership): SetupSection[] {
  const p = permissionsFor(m);
  return SETUP_SECTIONS.filter((s) => {
    if (s === "health") return p.editMedicines;
    if (s === "emergency") return p.editEmergency;
    if (s === "companion") return p.manage;
    return p.manage || m.role === "family";
  });
}

export type SetupState = "done" | "skipped";

export function setupProgress(progress: Record<string, SetupState | undefined>, sections: SetupSection[]) {
  const done = sections.filter((s) => progress[s] === "done" || progress[s] === "skipped").length;
  const next = sections.find((s) => !progress[s]) ?? null;
  return { done, total: sections.length, complete: done === sections.length, next };
}
