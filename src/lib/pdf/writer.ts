import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";

// A4 in points.
export const A4: [number, number] = [595.28, 841.89];
const MARGIN = 48;
const INK = rgb(0.1, 0.12, 0.2);
const MUTED = rgb(0.35, 0.37, 0.45);
const ACCENT = rgb(0.1, 0.3, 0.65);

/**
 * The standard PDF fonts only cover Latin 1. Anything else (smart quotes, dashes,
 * emoji) is mapped to a plain equivalent or dropped so a PDF never fails to build.
 */
export function pdfSafe(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/[\u2018\u2019\u201b]/g, "'")
    .replace(/[\u201c\u201d\u201f]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u00a0\u2007\u202f]/g, " ")
    .replace(/\r/g, "")
    .replace(/[^\n\x20-\x7E\xA1-\xFF]/g, "");
}

/** Greedy word wrap using the font's real widths. Long words are split. */
export function wrapText(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of pdfSafe(text).split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (let word of words) {
      while (font.widthOfTextAtSize(word, size) > width && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
        if (line) {
          out.push(line);
          line = "";
        }
        out.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

export class PdfWriter {
  doc!: PDFDocument;
  page!: PDFPage;
  font!: PDFFont;
  bold!: PDFFont;
  y = 0;
  private footer = "";

  static async create(footer = ""): Promise<PdfWriter> {
    const w = new PdfWriter();
    w.doc = await PDFDocument.create();
    w.font = await w.doc.embedFont(StandardFonts.Helvetica);
    w.bold = await w.doc.embedFont(StandardFonts.HelveticaBold);
    w.footer = pdfSafe(footer);
    w.newPage();
    return w;
  }

  get width(): number {
    return A4[0] - MARGIN * 2;
  }

  newPage(): void {
    this.page = this.doc.addPage(A4);
    this.y = A4[1] - MARGIN;
    if (this.footer) {
      this.page.drawText(this.footer, { x: MARGIN, y: 24, size: 8, font: this.font, color: MUTED });
    }
  }

  ensure(height: number): void {
    if (this.y - height < MARGIN) this.newPage();
  }

  text(value: string, opts: { size?: number; bold?: boolean; color?: "ink" | "muted" | "accent"; gap?: number; x?: number; width?: number } = {}): void {
    const size = opts.size ?? 11;
    const font = opts.bold ? this.bold : this.font;
    const color = opts.color === "muted" ? MUTED : opts.color === "accent" ? ACCENT : INK;
    const x = opts.x ?? MARGIN;
    const lines = wrapText(value, font, size, opts.width ?? this.width - (x - MARGIN));
    const lineHeight = size * 1.35;
    for (const line of lines) {
      this.ensure(lineHeight);
      this.y -= lineHeight;
      if (line) this.page.drawText(line, { x, y: this.y + size * 0.3, size, font, color });
    }
    this.y -= opts.gap ?? 4;
  }

  title(value: string, subtitle?: string): void {
    this.text(value, { size: 22, bold: true, gap: 2 });
    if (subtitle) this.text(subtitle, { size: 12, color: "muted", gap: 10 });
    this.rule();
  }

  heading(value: string): void {
    this.ensure(40);
    this.y -= 8;
    this.text(value, { size: 14, bold: true, color: "accent", gap: 4 });
  }

  /** "Label: value" on one line, skipped when the value is empty. */
  field(label: string, value: string | null | undefined): void {
    if (!value || !String(value).trim()) return;
    this.text(`${label}: ${value}`);
  }

  bullets(items: Array<string | null | undefined>): void {
    for (const item of items) {
      if (!item || !item.trim()) continue;
      const size = 11;
      this.ensure(size * 1.35);
      // The first line always lands on this page, so the bullet goes beside it.
      const page = this.page;
      const baseline = this.y - size * 1.35 + size * 0.3;
      this.text(item, { x: MARGIN + 14, size });
      page.drawCircle({ x: MARGIN + 5, y: baseline + 3.5, size: 2, color: INK });
    }
  }

  rule(): void {
    this.ensure(12);
    this.y -= 4;
    this.page.drawLine({ start: { x: MARGIN, y: this.y }, end: { x: A4[0] - MARGIN, y: this.y }, thickness: 0.75, color: MUTED });
    this.y -= 10;
  }

  async embedImage(bytes: Uint8Array, mime: string | null): Promise<PDFImage | null> {
    try {
      if (mime?.includes("png")) return await this.doc.embedPng(bytes);
      if (mime?.includes("jpeg") || mime?.includes("jpg")) return await this.doc.embedJpg(bytes);
      // Unknown type: try both.
      return await this.doc.embedJpg(bytes).catch(() => this.doc.embedPng(bytes));
    } catch {
      return null;
    }
  }

  /** Draws an image scaled to fit the box, at the current position or at an explicit place. */
  image(img: PDFImage, maxW: number, maxH: number, at?: { x: number; y: number }): { width: number; height: number } {
    const scale = Math.min(maxW / img.width, maxH / img.height, 1);
    const width = img.width * scale;
    const height = img.height * scale;
    if (at) {
      this.page.drawImage(img, { x: at.x, y: at.y - height, width, height });
    } else {
      this.ensure(height + 8);
      this.y -= height;
      this.page.drawImage(img, { x: MARGIN, y: this.y, width, height });
      this.y -= 8;
    }
    return { width, height };
  }

  async bytes(): Promise<Uint8Array> {
    return this.doc.save();
  }
}

export function pdfResponse(bytes: Uint8Array, filename: string): Response {
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename.replace(/[^A-Za-z0-9_.]/g, "_")}"`,
      "cache-control": "private, no-store",
    },
  });
}

export const PDF_MARGIN = MARGIN;
