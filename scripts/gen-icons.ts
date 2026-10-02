// Generates PWA icons from the Ndini logo mark. Run with: npm run icons
import sharp from "sharp";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public/icons");
mkdirSync(out, { recursive: true });

const logo = readFileSync(join(out, "icon.svg"));

// The mark: a person held inside an open circle of care.
const mark = (stroke: string, fill: string) => `
    <circle cx="256" cy="256" r="150" fill="none" stroke="${stroke}" stroke-width="34" stroke-linecap="round" stroke-dasharray="760 182" transform="rotate(-62 256 256)"/>
    <circle cx="256" cy="226" r="46" fill="${fill}"/>
    <path d="M176 352a80 80 0 0 1 160 0z" fill="${fill}"/>`;

// Maskable icons keep the mark inside the central safe zone on a full bleed background.
const maskable = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#642B38"/>
  <g transform="translate(256 256) scale(0.7) translate(-256 -256)">${mark("#F6F2EA", "#E9C9CD")}</g>
</svg>`);

// Monochrome badge for Android notification bars.
const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${mark("#FFFFFF", "#FFFFFF")}</svg>`);

async function main() {
  for (const size of [48, 72, 96, 128, 144, 152, 192, 256, 384, 512]) {
    await sharp(logo).resize(size, size).png().toFile(join(out, `icon-${size}.png`));
  }
  for (const size of [192, 512]) {
    await sharp(maskable).resize(size, size).png().toFile(join(out, `maskable-${size}.png`));
  }
  await sharp(maskable).resize(180, 180).png().toFile(join(out, "apple-touch-icon.png"));
  await sharp(maskable).resize(180, 180).png().toFile(join(out, "demo-apple-touch-icon.png"));
  await sharp(logo).resize(192, 192).png().toFile(join(out, "demo-icon-192.png"));
  await sharp(badge).resize(96, 96).png().toFile(join(out, "badge-96.png"));
  await sharp(logo).resize(32, 32).png().toFile(join(process.cwd(), "public/favicon-32.png"));
  console.log("Icons written to public/icons");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
