import { z } from "zod";

const noteSchema = z.object({ id: z.string().max(80), text: z.string().trim().min(1).max(1000), time: z.string().max(30) });
const stateSchema = z.object({ notes: z.array(noteSchema).max(50), approved: z.boolean(), visitDone: z.boolean(), medicineDone: z.boolean() });
export type DemoState = z.infer<typeof stateSchema>;
export type DemoAction = { type: "note"; text: string } | { type: "approve" | "visit" | "medicine" | "reset" };

export function initialDemoState(): DemoState {
  return { notes: [], approved: false, visitDone: false, medicineDone: false };
}

export function restoreDemoState(value: string | null): DemoState {
  try { return stateSchema.parse(JSON.parse(value ?? "null")); } catch { return initialDemoState(); }
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "note": {
      const text = action.text.trim();
      if (!text || text.length > 1000 || state.notes.length >= 50) return state;
      const now = new Date();
      return { ...state, notes: [{ id: crypto.randomUUID(), text, time: now.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }) }, ...state.notes] };
    }
    case "approve": return { ...state, approved: true };
    case "visit": return { ...state, visitDone: true };
    case "medicine": return { ...state, medicineDone: true };
    case "reset": return initialDemoState();
  }
}
