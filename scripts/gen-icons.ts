// Generates PWA icons from the Ndini logo mark. Run with: npm run icons
import sharp from "sharp";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public/icons");
mkdirSync(out, { recursive: true });

const logo = readFileSync(join(out, "icon.svg"));

// Maskable icons keep the mark inside the central safe zone on a full bleed background.
const maskable = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0E5B58"/>
  <g transform="translate(256 256) scale(0.62) translate(-256 -256)">
    <path d="M146 396V270c0-61 49-110 110-110s110 49 110 110v126" fill="none" stroke="#FAF6EF" stroke-width="52" stroke-linecap="round"/>
    <circle cx="256" cy="318" r="38" fill="#F0A366"/>
  </g>
</svg>`);

// Monochrome badge for Android notification bars.
const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path d="M146 396V270c0-61 49-110 110-110s110 49 110 110v126" fill="none" stroke="#FFFFFF" stroke-width="60" stroke-linecap="round"/>
  <circle cx="256" cy="318" r="42" fill="#FFFFFF"/>
</svg>`);

async function main() {
  for (const size of [48, 72, 96, 128, 144, 152, 192, 256, 384, 512]) {
    await sharp(logo).resize(size, size).png().toFile(join(out, `icon-${size}.png`));
  }
  for (const size of [192, 512]) {
    await sharp(maskable).resize(size, size).png().toFile(join(out, `maskable-${size}.png`));
  }
  await sharp(maskable).resize(180, 180).png().toFile(join(out, "apple-touch-icon.png"));
  await sharp(badge).resize(96, 96).png().toFile(join(out, "badge-96.png"));
  await sharp(logo).resize(32, 32).png().toFile(join(process.cwd(), "public/favicon-32.png"));
  console.log("Icons written to public/icons");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
