import QRCode from "qrcode";
import { rgb } from "pdf-lib";
import { A4, PDF_MARGIN, PdfWriter } from "@/lib/pdf/writer";
import { formatDayMonth, formatTimes } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

export type ImageData = { bytes: Uint8Array; mime: string | null } | null;

export type HandoverData = {
  person: {
    full_name: string;
    preferred_name: string | null;
    home_place: string | null;
    home_description: string | null;
    family_summary: string | null;
    work_summary: string | null;
    faith: string | null;
    likes: string[];
    dislikes: string[];
    upsets: string | null;
    calms: string | null;
    daily_routine: Array<{ time: string; activity: string }>;
  };
  photo: ImageData;
  people: Array<{ name: string; relationship: string | null; phone: string | null }>;
  chapters: Array<{ title: string; body: string | null }>;
  health: Record<string, string | null> | null;
  medicines: Array<{ name: string; dose: string; times: string[]; instructions: string | null }> | null;
  contacts: Array<{ name: string; relationship: string | null; phone: string }> | null;
};

const HEALTH_FIELDS = ["diagnosis", "hearing", "vision", "mobility", "allergies", "conditions", "doctor_name", "doctor_phone", "clinic", "medical_aid", "blood_group", "notes"] as const;

export async function buildHandoverPdf(d: HandoverData): Promise<Uint8Array> {
  const name = d.person.preferred_name || d.person.full_name;
  const w = await PdfWriter.create(t("pdf.footer"));
  if (d.photo) {
    const img = await w.embedImage(d.photo.bytes, d.photo.mime);
    if (img) w.image(img, 120, 140, { x: A4[0] - PDF_MARGIN - 120, y: A4[1] - PDF_MARGIN });
  }
  w.text(t("pdf.handoverTitle"), { size: 24, bold: true, width: w.width - 140 });
  w.text(t("pdf.handoverSubtitle", { name: d.person.full_name }), { size: 12, color: "muted", width: w.width - 140 });
  w.text(t("pdf.callMe", { name }), { size: 16, bold: true, width: w.width - 140, gap: 12 });
  if (d.photo) w.y = Math.min(w.y, A4[1] - PDF_MARGIN - 150);
  w.rule();

  if (d.contacts?.length) {
    w.heading(t("pdf.emergency"));
    w.bullets(d.contacts.map((c) => `${c.name}${c.relationship ? ` (${c.relationship})` : ""}: ${c.phone}`));
  }
  if (d.people.length) {
    w.heading(t("pdf.myPeople"));
    w.bullets(d.people.map((p) => `${p.name}${p.relationship ? `, ${p.relationship}` : ""}${p.phone ? `: ${p.phone}` : ""}`));
  }
  if (d.person.daily_routine.length) {
    w.heading(t("pdf.myDay"));
    w.bullets(d.person.daily_routine.map((r) => `${r.time} ${r.activity}`));
  }
  if (d.person.likes.length) {
    w.heading(t("pdf.likes"));
    w.bullets(d.person.likes);
  }
  if (d.person.dislikes.length) {
    w.heading(t("pdf.dislikes"));
    w.bullets(d.person.dislikes);
  }
  if (d.person.upsets) {
    w.heading(t("pdf.upsets"));
    w.text(d.person.upsets);
  }
  if (d.person.calms) {
    w.heading(t("pdf.calms"));
    w.text(d.person.calms);
  }
  if (d.health) {
    const lines = HEALTH_FIELDS.map((f) => (d.health?.[f] ? `${tDynamic(`health.${camel(f)}`, undefined, f)}: ${d.health[f]}` : null)).filter(Boolean) as string[];
    if (lines.length) {
      w.heading(t("pdf.health"));
      w.bullets(lines);
    }
  }
  if (d.medicines?.length) {
    w.heading(t("pdf.medicines"));
    w.bullets(d.medicines.map((m) => `${m.name}, ${m.dose}${m.times.length ? `, ${formatTimes(m.times)}` : ""}${m.instructions ? `. ${m.instructions}` : ""}`));
  }
  const story = [
    d.person.home_place || d.person.home_description ? `${t("pdf.home")}: ${[d.person.home_place, d.person.home_description].filter(Boolean).join(". ")}` : null,
    d.person.family_summary,
    d.person.work_summary ? `${t("pdf.work")}: ${d.person.work_summary}` : null,
    d.person.faith ? `${t("pdf.faith")}: ${d.person.faith}` : null,
  ].filter(Boolean) as string[];
  if (story.length || d.chapters.length) {
    w.heading(t("pdf.lifeStory"));
    for (const s of story) w.text(s);
    for (const c of d.chapters) {
      w.text(c.title, { bold: true, gap: 0 });
      if (c.body) w.text(c.body);
    }
  }
  return w.bytes();
}

function camel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

export type DoctorData = {
  personName: string;
  from: string;
  to: string;
  summary: {
    diary: Record<string, { entries: number; average: number | null }>;
    incidents: number;
    behaviour: { count: number; top_triggers: Array<{ trigger: string; count: number }> };
    medicines: { given: number; missed: number; refused: number };
  };
  health: Record<string, string | null> | null;
  medicines: Array<{ name: string; dose: string; times: string[] }>;
  questions: string[];
  aiSummary: string | null;
  today: Date;
};

export async function buildDoctorPdf(d: DoctorData): Promise<Uint8Array> {
  const w = await PdfWriter.create(t("doctor.generatedBy", { date: formatDayMonth(d.today) }));
  const day = (iso: string) => formatDayMonth(new Date(`${iso}T12:00:00`));
  w.title(`${t("doctor.pdfTitle")}: ${d.personName}`, t("doctor.period", { from: day(d.from), to: day(d.to) }));

  if (d.health) {
    const about = [d.health.diagnosis, d.health.stage, d.health.allergies ? `${tDynamic("health.allergies")}: ${d.health.allergies}` : null].filter(Boolean) as string[];
    if (about.length) {
      w.heading(t("doctor.about"));
      w.bullets(about);
    }
  }
  if (d.aiSummary) {
    w.heading(t("doctor.summary"));
    w.text(d.aiSummary);
  }

  w.heading(t("doctor.diaryTrends"));
  const kinds = Object.entries(d.summary.diary).filter(([kind]) => kind !== "note" && kind !== "incident");
  if (!kinds.length && !d.summary.incidents) w.text(t("doctor.noEntries"), { color: "muted" });
  w.bullets([
    ...kinds.map(([kind, v]) => {
      const label = tDynamic(`diary.kinds.${kind}`, undefined, kind);
      return v.average === null ? t("doctor.entriesOnly", { kind: label, entries: v.entries }) : t("doctor.average", { kind: label, entries: v.entries, avg: v.average });
    }),
    d.summary.incidents ? t("doctor.incidents", { count: d.summary.incidents }) : null,
  ]);

  w.heading(t("doctor.behaviour"));
  w.text(t("doctor.behaviourCount", { count: d.summary.behaviour.count }));
  if (d.summary.behaviour.top_triggers.length) {
    w.text(t("doctor.topTriggers", { list: d.summary.behaviour.top_triggers.map((x) => `${tDynamic(`diary.triggerOptions.${x.trigger}`, undefined, x.trigger)} (${x.count})`).join(", ") }));
  }

  w.heading(t("doctor.medicines"));
  w.text(t("doctor.adherence", d.summary.medicines));
  if (d.medicines.length) {
    w.text(t("doctor.currentMedicines"), { bold: true, gap: 2 });
    w.bullets(d.medicines.map((m) => `${m.name}, ${m.dose}${m.times.length ? `, ${formatTimes(m.times)}` : ""}`));
  }

  if (d.questions.length) {
    w.heading(t("doctor.questions"));
    w.bullets(d.questions);
  }
  w.y -= 6;
  w.text(t("app.infoOnly"), { size: 9, color: "muted" });
  return w.bytes();
}

async function qrPng(url: string): Promise<Uint8Array> {
  const dataUrl = await QRCode.toDataURL(url, { margin: 1, width: 360, errorCorrectionLevel: "M" });
  return Uint8Array.from(Buffer.from(dataUrl.split(",")[1], "base64"));
}

export type CardData = { firstName: string; url: string; contacts: Array<{ name: string; phone: string }> };

/** A credit card sized emergency card, twice on one page so one can go in a wallet and one on a bracelet tag. */
export async function buildCardPdf(d: CardData): Promise<Uint8Array> {
  const w = await PdfWriter.create();
  const qr = await w.doc.embedPng(await qrPng(d.url));
  const cardW = 243; // 85.6 mm
  const cardH = 153; // 54 mm
  for (let i = 0; i < 2; i++) {
    const x = PDF_MARGIN;
    const top = A4[1] - PDF_MARGIN - i * (cardH + 30);
    w.page.drawRectangle({ x, y: top - cardH, width: cardW, height: cardH, borderColor: rgb(0.2, 0.2, 0.2), borderWidth: 1 });
    w.page.drawImage(qr, { x: x + cardW - 100, y: top - 108, width: 92, height: 92 });
    w.page.drawText(t("safety.cardTitle"), { x: x + 10, y: top - 22, size: 12, font: w.bold });
    w.page.drawText(d.firstName.slice(0, 24), { x: x + 10, y: top - 40, size: 11, font: w.bold });
    w.page.drawText(t("safety.publicLive"), { x: x + 10, y: top - 55, size: 8, font: w.font });
    let y = top - 72;
    for (const c of d.contacts.slice(0, 3)) {
      w.page.drawText(`${c.name.slice(0, 20)}: ${c.phone}`, { x: x + 10, y, size: 8, font: w.font });
      y -= 12;
    }
    w.page.drawText(t("safety.cardScan"), { x: x + cardW - 100, y: top - 122, size: 7, font: w.font });
  }
  return w.bytes();
}

export type PosterData = {
  name: string;
  photo: ImageData;
  description: string | null;
  clothes: string | null;
  contacts: Array<{ name: string; phone: string }>;
};

export async function buildPosterPdf(d: PosterData): Promise<Uint8Array> {
  const w = await PdfWriter.create();
  w.text(t("safety.posterMissing"), { size: 48, bold: true, gap: 0 });
  w.text(d.name, { size: 30, bold: true, gap: 10 });
  if (d.photo) {
    const img = await w.embedImage(d.photo.bytes, d.photo.mime);
    if (img) w.image(img, w.width, 360);
  }
  w.text(t("safety.publicLive"), { size: 16, bold: true, gap: 8 });
  if (d.description) {
    w.text(t("safety.posterDescription"), { size: 14, bold: true, gap: 0 });
    w.text(d.description, { size: 14, gap: 8 });
  }
  if (d.clothes) {
    w.text(t("safety.posterLastWearing"), { size: 14, bold: true, gap: 0 });
    w.text(d.clothes, { size: 14, gap: 8 });
  }
  w.text(t("safety.posterCall"), { size: 16, bold: true, gap: 4 });
  for (const c of d.contacts) w.text(`${c.name}: ${c.phone}`, { size: 20, bold: true, gap: 2 });
  return w.bytes();
}
