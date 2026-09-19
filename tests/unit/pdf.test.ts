import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildCardPdf, buildDoctorPdf, buildHandoverPdf, buildPosterPdf } from "@/lib/pdf/documents";
import { pdfSafe, wrapText } from "@/lib/pdf/writer";

const isPdf = (b: Uint8Array) => Buffer.from(b.slice(0, 5)).toString() === "%PDF-";

describe("PDF helpers", () => {
  it("maps characters the standard fonts cannot draw", () => {
    expect(pdfSafe("\u201cHi\u201d \u2014 it\u2019s \u2026 \ud83d\ude00")).toBe('"Hi" - it\'s ... ');
  });

  it("wraps long text to the width", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const lines = wrapText("word ".repeat(60), font, 11, 200);
    expect(lines.length).toBeGreaterThan(5);
    for (const l of lines) expect(font.widthOfTextAtSize(l, 11)).toBeLessThanOrEqual(200);
  });
});

describe("PDF documents", () => {
  it("builds the handover sheet", async () => {
    const bytes = await buildHandoverPdf({
      person: { full_name: "Tendai Demo", preferred_name: "Baba", home_place: "Mutare", home_description: null, family_summary: null, work_summary: "Teacher", faith: null, likes: ["Hymns"], dislikes: [], upsets: null, calms: "Music", daily_routine: [{ time: "07:00", activity: "Tea" }] },
      photo: null,
      people: [{ name: "Rudo", relationship: "Daughter", phone: "+263 77 000 0000" }],
      chapters: Array.from({ length: 40 }, (_, i) => ({ title: `Chapter ${i}`, body: "A long paragraph of life story. ".repeat(8) })),
      health: { diagnosis: "Alzheimer's disease" },
      medicines: [{ name: "Donepezil", dose: "5 mg", times: ["08:00:00"], instructions: null }],
      contacts: null,
    });
    expect(isPdf(bytes)).toBe(true);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });

  it("builds the doctor summary, card and poster", async () => {
    const doctor = await buildDoctorPdf({
      personName: "Tendai Demo",
      from: "2026-09-01",
      to: "2026-09-19",
      summary: { diary: { mood: { entries: 4, average: 3.5 } }, incidents: 1, behaviour: { count: 2, top_triggers: [{ trigger: "noise", count: 2 }] }, medicines: { given: 20, missed: 1, refused: 1 } },
      health: null,
      medicines: [],
      questions: ["Is the new sleep pattern a concern?"],
      aiSummary: null,
      today: new Date(2026, 8, 19),
    });
    const card = await buildCardPdf({ firstName: "Tendai", url: "https://example.com/e/token", contacts: [{ name: "Rudo", phone: "+263 77" }] });
    const poster = await buildPosterPdf({ name: "Tendai Demo", photo: null, description: "Tall, grey hair", clothes: "Blue shirt", contacts: [{ name: "Rudo", phone: "+263 77" }] });
    for (const b of [doctor, card, poster]) expect(isPdf(b)).toBe(true);
  });
});
