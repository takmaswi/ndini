import { describe, expect, it } from "vitest";
import {
  buildRequest,
  capFor,
  capReached,
  checkCompanionReply,
  cleanCaption,
  companionSystemPrompt,
  detectDistress,
  factLines,
  mentionsMedicine,
  modelEnvFrom,
  modelsFor,
  monthStart,
  noDashes,
  parseCitations,
  parseCompletion,
  parseStory,
  routeQuestion,
  type ProfileFacts,
} from "../../supabase/functions/_shared/ai-core";
import { isUrgent, pushText, weekStart, weeklyLines } from "../../supabase/functions/_shared/notify-core";

const env = modelEnvFrom((k) => ({ AI_MODEL_FAST: "fast/model", AI_MODEL_SMART: "smart/model", AI_MODEL_FALLBACKS: "backup/one, fast/model" })[k]);

const facts: ProfileFacts = {
  name: "Tendai Demo",
  preferredName: "Baba",
  homePlace: "Mutare",
  homeDescription: "A house with a mango tree",
  family: "Father of three",
  work: "Teacher for 30 years",
  faith: null,
  proud: null,
  favourites: ["Sadza", "Radio"],
  likes: ["Hymns"],
  people: [{ name: "Rudo", relationship: "Daughter", phrase: "your daughter Rudo" }],
  chapters: [{ title: "School", body: "Went to Goromonzi" }],
  memories: [{ title: "Wedding day", caption: "Baba and Amai, 1970", body: null, transcript: null }],
};

describe("model routing", () => {
  it("uses FAST for captions and SMART for the Companion, with fallbacks and no repeats", () => {
    expect(modelsFor("caption", env)).toEqual(["fast/model", "backup/one"]);
    expect(modelsFor("companion_chat", env)).toEqual(["smart/model", "backup/one", "fast/model"]);
    expect(modelsFor("story_draft", env)[0]).toBe("smart/model");
  });

  it("falls back to built in defaults", () => {
    const d = modelEnvFrom(() => undefined);
    expect(d.fast).toContain("haiku");
    expect(d.fallbacks.length).toBeGreaterThan(0);
  });

  it("asks OpenRouter for zero data retention providers and usage", () => {
    const body = buildRequest("care_qa", [{ role: "user", content: "hi" }], env);
    expect(body.provider).toEqual({ zdr: true });
    expect(body.models[0]).toBe("fast/model");
    expect(body.usage).toEqual({ include: true });
  });

  it("reads completions and rejects empty ones", () => {
    const c = parseCompletion({ model: "m", choices: [{ message: { content: " Hi " } }], usage: { prompt_tokens: 3, completion_tokens: 2, cost: 0.01 } });
    expect(c).toEqual({ text: "Hi", model: "m", promptTokens: 3, completionTokens: 2, cost: 0.01 });
    expect(() => parseCompletion({ choices: [] })).toThrow();
    expect(() => parseCompletion({ error: { message: "bad key" } })).toThrow("bad key");
  });
});

describe("spending cap", () => {
  it("prefers the circle's own cap", () => {
    expect(capFor(2, "10")).toBe(2);
    expect(capFor("0", "10")).toBe(0);
    expect(capFor(null, "7")).toBe(7);
    expect(capFor(null, undefined)).toBe(10);
    expect(capReached(10, 10)).toBe(true);
    expect(capReached(9.99, 10)).toBe(false);
    expect(monthStart(new Date(Date.UTC(2026, 8, 19)))).toBe("2026-09-01");
  });
});

describe("Companion safety", () => {
  it("spots distress", () => {
    for (const s of ["I am scared", "My leg hurts", "I want to go home", "Where am I?", "help me please", "I am lost"]) expect(detectDistress(s), s).toBe(true);
    for (const s of ["Tell me about the farm", "I like hymns", "Good morning"]) expect(detectDistress(s), s).toBe(false);
  });

  it("spots medicine questions", () => {
    expect(mentionsMedicine("Did I take my pills?")).toBe(true);
    expect(mentionsMedicine("Tell me about Rudo")).toBe(false);
  });

  it("blocks replies that pretend to be family, give medicine advice or correct the person", () => {
    expect(checkCompanionReply("I am your daughter Rudo.")).toEqual({ ok: false, reason: "human" });
    expect(checkCompanionReply("I'm a real person, I promise.")).toEqual({ ok: false, reason: "human" });
    expect(checkCompanionReply("You should take two tablets now.")).toEqual({ ok: false, reason: "medical" });
    expect(checkCompanionReply("That's not true, Rudo lives in Harare.")).toEqual({ ok: false, reason: "correcting" });
    expect(checkCompanionReply("Do you remember your wedding?")).toEqual({ ok: false, reason: "correcting" });
  });

  it("keeps replies short with at most one question", () => {
    const r = checkCompanionReply("Hello Baba. The farm was lovely. Did you grow maize? What about cows? It was sunny. More text.");
    expect(r).toEqual({ ok: true, text: "Hello Baba. The farm was lovely. Did you grow maize?" });
  });

  it("gives the model only approved facts", () => {
    const lines = factLines(facts);
    expect(lines.join(" ")).toContain("your daughter Rudo");
    expect(lines.join(" ")).toContain("Baba and Amai, 1970");
    const prompt = companionSystemPrompt(facts);
    expect(prompt).toContain("Never invent memories");
    expect(prompt).toContain("not a family member");
    expect(prompt).toContain("Never talk about medicines");
    expect(prompt).toContain("Ask at most one question");
  });
});

describe("care questions", () => {
  it("sends urgent and medical questions to people, not the model", () => {
    expect(routeQuestion("He collapsed and is not breathing")).toBe("urgent");
    expect(routeQuestion("What dose of memantine is right?")).toBe("medical");
    expect(routeQuestion("How can I help him sleep at night?")).toBe("search");
  });

  it("cites the articles used", () => {
    const articles = [
      { slug: "a", title: "Eating", body: "" },
      { slug: "b", title: "Sleep", body: "" },
    ];
    const r = parseCitations("Offer small drinks often. [2]", articles);
    expect(r.text).toBe("Offer small drinks often.");
    expect(r.used.map((a) => a.slug)).toEqual(["b"]);
  });
});

describe("output cleaning", () => {
  it("removes dashes from model output", () => {
    expect(noDashes("Baba \u2014 at home")).toBe("Baba, at home");
    expect(noDashes("well-being")).toBe("well being");
    expect(cleanCaption('"Baba at the farm \u2013 1975"')).toBe("Baba at the farm, 1975");
  });

  it("reads story drafts as JSON or plain text", () => {
    expect(parseStory('Here: {"title":"Growing up","body":"You grew up in Mutare.","captions":["Baba, 1960"]}')).toEqual({ title: "Growing up", body: "You grew up in Mutare.", captions: ["Baba, 1960"] });
    expect(parseStory("Just text", "Life story").title).toBe("Life story");
  });
});

describe("notifications and weekly update", () => {
  it("renders push text from the i18n file", () => {
    expect(pushText("medicine_missed", { medicine: "Donepezil", status: "refused" })).toEqual({ title: "Medicine refused", body: "Donepezil was marked as refused." });
    expect(pushText("unknown", {}).title).toBe("Ndini");
    expect(isUrgent("distress")).toBe(true);
    expect(isUrgent("weekly_update")).toBe(false);
  });

  it("builds the weekly lines", () => {
    const lines = weeklyLines({ diary: { mood: { entries: 5, average: 3.4 }, note: { entries: 2, average: null } }, behaviour: { count: 1 }, medicines: { given: 10, missed: 1, refused: 0 }, visits: 2 });
    expect(lines).toEqual(["Mood: average 3.4 out of 5 from 5 notes.", "1 behaviour entry this week.", "Medicines: 10 given, 1 missed, 0 refused.", "2 visits."]);
    expect(weeklyLines({ diary: {}, behaviour: { count: 0 }, medicines: { given: 0, missed: 0, refused: 0 }, visits: 0 })).toEqual(["A quiet week with no diary notes."]);
    expect(weekStart(new Date(Date.UTC(2026, 8, 20)))).toBe("2026-09-14");
  });
});
