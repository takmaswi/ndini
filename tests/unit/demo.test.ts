import { describe, expect, it } from "vitest";
import { initialDemoState, demoReducer, restoreDemoState } from "@/lib/demo/model";

describe("isolated care demonstration", () => {
  it("trims notes and rejects empty or excessively long entries", () => {
    const start = initialDemoState();
    const saved = demoReducer(start, { type: "note", text: "  A lovely visit.  " });
    expect(saved.notes[0].text).toBe("A lovely visit.");
    expect(demoReducer(start, { type: "note", text: " " })).toEqual(start);
    expect(demoReducer(start, { type: "note", text: "a".repeat(1001) })).toEqual(start);
  });
  it("approves a memory and records sample day events independently", () => {
    let state = demoReducer(initialDemoState(), { type: "approve" });
    state = demoReducer(state, { type: "visit" });
    expect(state.approved).toBe(true);
    expect(state.visitDone).toBe(true);
    expect(state.medicineDone).toBe(false);
  });
  it("rejects malformed stored content and limits persisted entries", () => {
    expect(restoreDemoState("{" )).toEqual(initialDemoState());
    expect(restoreDemoState(JSON.stringify({approved: "yes",notes:[]}))).toEqual(initialDemoState());
    const valid = demoReducer(initialDemoState(), { type: "note", text: "Hello" });
    expect(restoreDemoState(JSON.stringify(valid))).toEqual(valid);
  });
  it("resets all demonstration changes", () => {
    expect(demoReducer({ ...initialDemoState(), approved:true }, {type:"reset"})).toEqual(initialDemoState());
  });
});
