import { describe, expect, it } from "vitest";
import { isOn, permissionsFor, setupProgress, setupSectionsFor, visibleNav, type Membership } from "@/lib/permissions";

const m = (role: Membership["role"], extra: Partial<Membership> = {}): Membership => ({ role, health_access: false, can_manage: false, ...extra });

describe("permissions", () => {
  it("gives a Lead everything", () => {
    const p = permissionsFor(m("lead"));
    expect(p).toMatchObject({ isLead: true, manage: true, seeHealth: true, writeHealth: true, editMedicines: true, seeSafety: true, editEmergency: true });
  });

  it("never lets a friend see health, the diary or safety details", () => {
    const p = permissionsFor(m("friend", { can_manage: true }));
    expect(p.seeHealth).toBe(false);
    expect(p.seeCare).toBe(false);
    expect(p.seeSafety).toBe(false);
    expect(p.addMemories).toBe(true);
    const nav = visibleNav(m("friend"), {});
    expect(nav).not.toContain("medicines");
    expect(nav).not.toContain("diary");
    expect(nav).not.toContain("safety");
    expect(nav).toContain("inbox");
  });

  it("hides health from a carer until a Lead approves", () => {
    expect(permissionsFor(m("carer")).seeHealth).toBe(false);
    expect(permissionsFor(m("carer", { health_access: true })).seeHealth).toBe(true);
    expect(permissionsFor(m("carer")).logCare).toBe(true);
    expect(setupSectionsFor(m("carer"))).not.toContain("health");
  });

  it("keeps clinicians read only", () => {
    const p = permissionsFor(m("clinician", { can_manage: true }));
    expect(p.readOnly).toBe(true);
    expect(p.manage).toBe(false);
    expect(p.logCare).toBe(false);
    expect(p.seeHealth).toBe(true);
  });

  it("hides modules that are switched off", () => {
    expect(isOn({}, "diary")).toBe(true);
    expect(isOn({ diary: false }, "diary")).toBe(false);
    const nav = visibleNav(m("lead"), { medicines: false, ai: false });
    expect(nav).not.toContain("medicines");
    expect(nav).not.toContain("transcripts");
    expect(nav).toContain("audit");
  });

  it("counts setup progress, including skipped sections", () => {
    const sections = setupSectionsFor(m("lead"));
    const p = setupProgress({ identity: "done", people: "skipped" }, sections);
    expect(p.done).toBe(2);
    expect(p.total).toBe(sections.length);
    expect(p.next).toBe("chapters");
    expect(p.complete).toBe(false);
  });
});
