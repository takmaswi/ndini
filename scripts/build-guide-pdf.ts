// Builds docs/Ndini_Setup_and_Deploy_Guide.pdf, the owner's step by step guide.
// Run: npm run guide:pdf
import { mkdirSync, writeFileSync } from "node:fs";
import { StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { PdfWriter, PDF_MARGIN, wrapText } from "../src/lib/pdf/writer";

type Block = { h: string } | { p: string } | { list: string[] } | { steps: string[] } | { code: string[] } | { note: string };

const SECTIONS: Array<{ title: string; blocks: Block[] }> = [
  {
    title: "1. What you need",
    blocks: [
      { p: "Ndini has two parts. The web app runs on Vercel. The database, sign in, file storage and background jobs run on Supabase. You need:" },
      {
        list: [
          "A Supabase account (supabase.com). The free plan is enough to start.",
          "A Vercel account (vercel.com), linked to the GitHub account that holds the Ndini code.",
          "An OpenRouter account and key (openrouter.ai) for the AI features. Optional: Ndini works without it and AI features say they are not set up.",
          "An ElevenLabs key for automatic voice note transcripts. Optional.",
          "An SMS provider in Supabase (for example Twilio) if people should sign in with a phone number. Email sign in works without it.",
          "On this computer: Git, Node.js 22, Docker Desktop and the Supabase CLI (npx supabase works without installing it).",
          "An Android tablet for the Companion screen, ideally 10 inches or larger.",
        ],
      },
    ],
  },
  {
    title: "2. Set environment variables in PowerShell",
    blocks: [
      { p: "Keys are never written into the code. For local work, set them in your Windows user environment once, then open a new PowerShell window:" },
      {
        code: [
          '[Environment]::SetEnvironmentVariable("OPENROUTER_API_KEY", "your key", "User")',
          '[Environment]::SetEnvironmentVariable("ELEVENLABS_API_KEY", "your key", "User")',
        ],
      },
      { p: "To set one only for the current window:" },
      { code: ['$env:OPENROUTER_API_KEY = "your key"'] },
      { p: "npm run env:local reads these and writes them into .env.local and supabase/functions/.env. Both files are ignored by Git, so keys are never committed. The full list of settings is in .env.example." },
    ],
  },
  {
    title: "3. Run Ndini on this computer",
    blocks: [
      { p: "Start Docker Desktop first. Then, in the project folder:" },
      {
        code: [
          "cd C:\\Users\\Dell\\Projects\\ndini",
          "npm install",
          "npm run db:start",
          "npm run env:local",
          "npm run seed:demo",
          "npm run dev -- -p 3100",
        ],
      },
      { p: "In a second PowerShell window, start the server functions (AI, push, weekly update, transcripts):" },
      { code: ["npm run functions:serve"] },
      {
        list: [
          "Open http://localhost:3100 in Chrome.",
          "Sign in with lead.demo@example.com. The code arrives in the local mailbox at http://127.0.0.1:55324.",
          "The demo circle is called Baba Demo's circle. The Companion PIN is 1234.",
          "Database admin (Supabase Studio) is at http://127.0.0.1:55323.",
        ],
      },
      { p: "To check everything works, run all tests:" },
      { code: ["npm run test:all"] },
    ],
  },
  {
    title: "4. Create the Supabase project and push the database",
    blocks: [
      {
        steps: [
          "At supabase.com create a new project. Pick the region closest to Zimbabwe (for example Europe West or South Africa if offered). Save the database password somewhere safe.",
          "In Project Settings, API, copy the Project URL, the anon key and the service role key. The service role key is secret: never put it in the browser or share it.",
          "Link this folder to the project and push all migrations. The project ref is the part of the URL before .supabase.co.",
        ],
      },
      { code: ["npx supabase login", "npx supabase link --project-ref YOUR_PROJECT_REF", "npx supabase db push"] },
      {
        steps: [
          "In Database, Extensions, check that pg_cron and pg_net are switched on. The migration switches them on where allowed.",
          "In Authentication, URL Configuration, set Site URL to your web address (for example https://ndini.vercel.app) and add https://ndini.vercel.app/** to Redirect URLs.",
          "In Authentication, Email Templates, open Magic Link and Confirm signup. Paste the contents of supabase/templates/magic_link.html into both, so emails carry the six digit code as well as the link.",
          "For phone sign in: Authentication, Providers, Phone. Switch it on and enter your SMS provider details.",
        ],
      },
    ],
  },
  {
    title: "5. Deploy the server functions and set secrets",
    blocks: [
      { p: "Set the secrets the functions need. Replace the values with your own:" },
      {
        code: [
          "npx supabase secrets set OPENROUTER_API_KEY=your_key",
          "npx supabase secrets set APP_URL=https://ndini.vercel.app",
          "npx supabase secrets set AI_MODEL_FAST=anthropic/claude-haiku-4.5",
          "npx supabase secrets set AI_MODEL_SMART=anthropic/claude-sonnet-5",
          "npx supabase secrets set AI_MODEL_FALLBACKS=anthropic/claude-sonnet-4.6,google/gemini-2.5-flash",
          "npx supabase secrets set AI_MONTHLY_CAP_USD=10",
          "npx supabase secrets set ELEVENLABS_API_KEY=your_key",
          "npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com",
        ],
      },
      { p: "Then deploy the four functions:" },
      { code: ["npx supabase functions deploy ai", "npx supabase functions deploy transcribe", "npx supabase functions deploy push", "npx supabase functions deploy weekly-update"] },
      { p: "The background jobs (late medicine checks, push delivery, the Sunday weekly update) need to know where the functions live. In the Supabase SQL Editor run, with your own values:" },
      {
        code: [
          "select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'ndini_project_url');",
          "select vault.create_secret('YOUR_SERVICE_ROLE_KEY', 'ndini_service_role_key');",
        ],
      },
      { note: "Until these two secrets exist the jobs quietly do nothing. In app notifications still work; only phone pushes and the automatic Sunday update wait for this step." },
    ],
  },
  {
    title: "6. Make push notification keys (VAPID)",
    blocks: [
      { p: "Push notifications need one key pair for the whole app. Make it once:" },
      { code: ["npm run vapid"] },
      {
        list: [
          "Put the public key in Vercel as NEXT_PUBLIC_VAPID_PUBLIC_KEY.",
          "Put both keys in Supabase secrets as VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (step 5).",
          "Keep the private key secret. If you ever change the keys, everyone has to switch push on again in Settings.",
          "On iPhone and iPad, push only works after the person adds Ndini to the Home Screen. The Settings page explains this.",
        ],
      },
    ],
  },
  {
    title: "7. Deploy the web app on Vercel",
    blocks: [
      {
        steps: [
          "Push the code to GitHub. Merge the build branch into main through a pull request.",
          "In Vercel choose Add New Project and import the repository. Vercel detects Next.js. The build command in package.json (next build with webpack) is used automatically.",
          "In Settings, Environment Variables, add: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, APP_URL, NEXT_PUBLIC_APP_URL and NEXT_PUBLIC_VAPID_PUBLIC_KEY. The OpenRouter key is not needed in Vercel: only the Supabase function uses it.",
          "Deploy. Open the address Vercel gives you and sign in.",
          "If you use your own domain, add it in Vercel, then update APP_URL, NEXT_PUBLIC_APP_URL and the Supabase Site URL to match. Printed QR cards use this address, so settle the domain before printing.",
        ],
      },
    ],
  },
  {
    title: "8. Set up the Android tablet",
    blocks: [
      {
        steps: [
          "Connect the tablet to WiFi. Open Chrome and go to your Ndini address.",
          "Sign in as a Lead or family member, open the circle and choose Open Companion.",
          "In the Chrome menu choose Install app (or Add to Home screen). Open Ndini from the new icon. It opens straight to the Companion.",
          "Wait until the photos and music appear. Everything approved is now saved on the tablet and works without internet.",
          "Turn on screen pinning so the person cannot leave by accident: Settings, Security (or Security and privacy), More security settings, App pinning, switch it on.",
          "Open Ndini, tap the Recent apps button, tap the Ndini icon at the top of its card and choose Pin. To unpin, hold Back and Recent apps together, then enter the tablet PIN.",
          "In tablet Settings, Display, set Screen timeout to the longest option. Ndini also keeps the screen awake while it is open.",
          "Turn the volume up and keep the charger connected where the tablet lives.",
        ],
      },
      { note: "Leaving the Companion inside Ndini needs the Circle PIN set in Companion controls. Screen pinning adds a second lock at the tablet level." },
    ],
  },
  {
    title: "9. First day checklist",
    blocks: [
      {
        steps: [
          "Sign in and choose who is setting this up. Family chooses I am family or a guardian.",
          "Fill in the profile: name, what they like to be called, home, family, work and faith.",
          "Add My people with a clear photo, how they are related (for example your daughter Rudo) and a phone or WhatsApp number. A short voice message from each person helps a lot.",
          "Add life chapters: childhood, school, work, marriage, children and today.",
          "Add likes, dislikes, what can upset them and what helps them feel calm.",
          "Set the daily routine, then reminders for water, meals and medicines.",
          "Add medicines exactly as written on the label. Ndini never gives dosing advice.",
          "Fill in the emergency card, print it from Safety and put it in a wallet or bracelet. Fill in the missing person pack.",
          "In Companion controls set the Circle PIN, the text size and a calm message, ideally recorded in a familiar voice.",
          "Invite family, carers and friends from Members. Approve health access for carers who give medicines.",
          "Ask everyone to send photos, voice notes and songs to the memory inbox, then approve them.",
          "Set up the tablet (section 8) and sit with the person the first time they use it.",
          "Each person switches on push notifications in Settings on their own phone.",
        ],
      },
    ],
  },
  {
    title: "10. If something goes wrong",
    blocks: [
      {
        list: [
          "AI says it is not set up: the OpenRouter key is missing from Supabase secrets (step 5).",
          "AI says the monthly limit is reached: a Lead can raise it in Settings.",
          "No phone notifications: check the VAPID keys (step 6), the Vault secrets (step 5) and that push is switched on in Settings on that phone.",
          "The Companion shows old photos: connect the tablet to WiFi and open the Companion. It updates by itself within a few minutes.",
          "Someone cannot see medicines: a Lead has to approve health access for carers in Members.",
          "Local stack will not start: restart Docker Desktop, then run npm run db:start again.",
        ],
      },
    ],
  },
];

async function main() {
  const w = await PdfWriter.create("Ndini setup and deploy guide");
  const mono: PDFFont = await w.doc.embedFont(StandardFonts.Courier);
  const MONO_SIZE = 8.5;

  const code = (lines: string[]) => {
    const wrapped = lines.flatMap((l) => wrapText(l, mono, MONO_SIZE, w.width - 16));
    const lh = MONO_SIZE * 1.45;
    let i = 0;
    while (i < wrapped.length) {
      w.ensure(lh + 12);
      const room = Math.max(1, Math.floor((w.y - PDF_MARGIN - 12) / lh));
      const chunk = wrapped.slice(i, i + room);
      const h = chunk.length * lh + 10;
      w.page.drawRectangle({ x: PDF_MARGIN, y: w.y - h, width: w.width, height: h, color: rgb(0.94, 0.95, 0.96) });
      chunk.forEach((line, j) => w.page.drawText(line, { x: PDF_MARGIN + 8, y: w.y - 5 - (j + 1) * lh + 2.5, size: MONO_SIZE, font: mono, color: rgb(0.1, 0.12, 0.2) }));
      w.y -= h + 6;
      i += chunk.length;
    }
  };

  w.text("Ndini", { size: 30, bold: true, gap: 0 });
  w.text("Setup and deploy guide", { size: 18, color: "muted", gap: 6 });
  w.text("How to run Ndini on your computer, put it online, set up the tablet and prepare the first profile. Follow the sections in order the first time.", { gap: 4 });
  w.rule();

  for (const section of SECTIONS) {
    w.heading(section.title);
    for (const b of section.blocks) {
      if ("h" in b) w.text(b.h, { bold: true });
      else if ("p" in b) w.text(b.p, { gap: 6 });
      else if ("list" in b) w.bullets(b.list);
      else if ("steps" in b) b.steps.forEach((s, i) => w.text(`${i + 1}. ${s}`, { x: PDF_MARGIN + 6, gap: 3 }));
      else if ("code" in b) code(b.code);
      else if ("note" in b) w.text(b.note, { color: "muted", gap: 6 });
    }
  }

  mkdirSync("docs", { recursive: true });
  writeFileSync("docs/Ndini_Setup_and_Deploy_Guide.pdf", await w.bytes());
  console.log("Wrote docs/Ndini_Setup_and_Deploy_Guide.pdf");
}

void main();
