// Seeds a demo circle with invented people, placeholder pictures and silent audio.
// No real family data. Safe to run again: it replaces the previous demo circle.
// Usage: npm run seed:demo   (reads .env.local; needs SUPABASE_SERVICE_ROLE_KEY)
import { existsSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (run npm run env:local first).");
  process.exit(1);
}

export const DEMO_PIN = "1234";
export const DEMO_USERS = {
  lead: { email: "lead.demo@example.com", name: "Rudo Demo", role: "lead", relationship: "Daughter", phone: "+263 77 000 0001" },
  family: { email: "family.demo@example.com", name: "Tendai Demo", role: "family", relationship: "Son", phone: "+263 77 000 0002" },
  carer: { email: "carer.demo@example.com", name: "Chipo Demo", role: "carer", relationship: "Carer", phone: "+263 77 000 0003" },
  friend: { email: "friend.demo@example.com", name: "Farai Demo", role: "friend", relationship: "Friend from church", phone: "+263 77 000 0004" },
  clinician: { email: "clinician.demo@example.com", name: "Dr Demo", role: "clinician", relationship: "Doctor", phone: "+263 77 000 0005" },
} as const;

const sb: SupabaseClient = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

function check<R extends { data: unknown; error: unknown }>(res: R, what: string): NonNullable<Extract<R, { error: null }>["data"]> {
  if (res.error || res.data === null) {
    console.error(`Failed: ${what}`, res.error);
    process.exit(1);
  }
  return res.data as NonNullable<Extract<R, { error: null }>["data"]>;
}

// Placeholder pictures ----------------------------------------------------------

async function portrait(initial: string, bg: string): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="${bg}"/>
    <circle cx="200" cy="160" r="80" fill="#FAF6EF" opacity="0.92"/>
    <path d="M60 400c10-95 70-140 140-140s130 45 140 140z" fill="#FAF6EF" opacity="0.92"/>
    <text x="200" y="185" text-anchor="middle" font-family="Arial" font-size="80" font-weight="700" fill="${bg}">${initial}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function scene(kind: "hills" | "car" | "church" | "wedding" | "school" | "garden", sky: string): Promise<Buffer> {
  const parts: Record<string, string> = {
    hills: `<path d="M0 420l160-160 120 90 140-170 180 240v180H0z" fill="#3f7d4f"/><circle cx="480" cy="120" r="50" fill="#f5d442"/>`,
    car: `<rect x="130" y="300" width="340" height="90" rx="30" fill="#b5541c"/><path d="M190 300l40-70h140l40 70z" fill="#d97b3a"/><circle cx="200" cy="395" r="36" fill="#222"/><circle cx="400" cy="395" r="36" fill="#222"/>`,
    church: `<rect x="220" y="220" width="160" height="200" fill="#faf6ef"/><path d="M200 230l100-90 100 90z" fill="#8b5a2b"/><rect x="290" y="80" width="20" height="70" fill="#8b5a2b"/><rect x="275" y="100" width="50" height="16" fill="#8b5a2b"/><rect x="280" y="330" width="40" height="90" fill="#8b5a2b"/>`,
    wedding: `<circle cx="240" cy="250" r="60" fill="#faf6ef"/><circle cx="360" cy="250" r="60" fill="#faf6ef"/><path d="M180 480c0-100 40-150 60-150s60 50 60 150z" fill="#faf6ef"/><path d="M300 480c0-100 40-150 60-150s60 50 60 150z" fill="#2b2d42"/>`,
    school: `<rect x="140" y="220" width="320" height="200" fill="#e07a5f"/><path d="M120 230l180-110 180 110z" fill="#2b2d42"/><rect x="270" y="320" width="60" height="100" fill="#2b2d42"/>`,
    garden: `<rect x="0" y="360" width="600" height="120" fill="#3f7d4f"/><circle cx="160" cy="300" r="40" fill="#d64545"/><circle cx="300" cy="280" r="45" fill="#f5d442"/><circle cx="440" cy="300" r="40" fill="#8a5cc2"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480"><rect width="600" height="480" fill="${sky}"/>${parts[kind]}</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
}

/** A silent WAV file, so sample audio plays without any real recording. */
function silentWav(seconds: number): Buffer {
  const rate = 8000;
  const samples = rate * seconds;
  const buf = Buffer.alloc(44 + samples);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples, 40);
  buf.fill(128, 44);
  return buf;
}

// Helpers -----------------------------------------------------------------------

async function ensureUser(email: string, name: string): Promise<string> {
  const list = check(await sb.auth.admin.listUsers({ perPage: 1000 }), "list users");
  const found = list.users.find((u) => u.email === email);
  if (found) return found.id;
  const created = check(await sb.auth.admin.createUser({ email, email_confirm: true, user_metadata: { display_name: name } }), `create ${email}`);
  return created.user!.id;
}

async function upload(circleId: string, uploader: string, body: Buffer, mime: string, ext: string, opts: { sensitive?: boolean; duration?: number } = {}) {
  const path = `${circleId}/${opts.sensitive ? "safety" : "general"}/${randomUUID()}.${ext}`;
  check(await sb.storage.from("circle-media").upload(path, body, { contentType: mime }), `upload ${path}`);
  const row = check(
    await sb
      .from("media")
      .insert({
        circle_id: circleId,
        storage_path: path,
        kind: mime.startsWith("image") ? "image" : "audio",
        mime_type: mime,
        size_bytes: body.length,
        duration_seconds: opts.duration ?? null,
        is_sensitive: Boolean(opts.sensitive),
        uploaded_by: uploader,
      })
      .select("id")
      .single(),
    "media row",
  );
  return (row as { id: string }).id;
}

function at(dayOffset: number, hh: number, mm = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
}

function isoDay(dayOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d.toISOString().slice(0, 10);
}

async function removeOldDemo(leadId: string) {
  const old = check(await sb.from("circles").select("id").eq("created_by", leadId).eq("name", "Baba Demo's circle"), "find old demo");
  for (const c of (old ?? []) as Array<{ id: string }>) {
    const media = check(await sb.from("media").select("storage_path").eq("circle_id", c.id), "old media") as Array<{ storage_path: string }>;
    if (media.length) await sb.storage.from("circle-media").remove(media.map((m) => m.storage_path));
    check(await sb.from("circles").delete().eq("id", c.id), "delete old demo");
  }
}

// Seed --------------------------------------------------------------------------

async function main() {
  const ids: Record<keyof typeof DEMO_USERS, string> = {} as Record<keyof typeof DEMO_USERS, string>;
  for (const [key, u] of Object.entries(DEMO_USERS) as Array<[keyof typeof DEMO_USERS, (typeof DEMO_USERS)[keyof typeof DEMO_USERS]]>) {
    ids[key] = await ensureUser(u.email, u.name);
    await sb.from("users_profile").update({ display_name: u.name }).eq("id", ids[key]);
  }
  await removeOldDemo(ids.lead);

  const circle = check(await sb.from("circles").insert({ name: "Baba Demo's circle", created_by: ids.lead, setup_path: "family" }).select("id").single(), "circle") as { id: string };
  const cid = circle.id;

  const members = check(
    await sb
      .from("circle_members")
      .insert(
        (Object.keys(DEMO_USERS) as Array<keyof typeof DEMO_USERS>).map((k) => ({
          circle_id: cid,
          user_id: ids[k],
          role: DEMO_USERS[k].role,
          display_name: DEMO_USERS[k].name,
          relationship: DEMO_USERS[k].relationship,
          phone: DEMO_USERS[k].phone,
          whatsapp: DEMO_USERS[k].phone,
          health_access: k === "carer",
        })),
      )
      .select("id, user_id"),
    "members",
  ) as Array<{ id: string; user_id: string }>;
  const memberId = (k: keyof typeof DEMO_USERS) => members.find((m) => m.user_id === ids[k])!.id;

  // Pictures and sounds.
  const img = async (buf: Buffer) => upload(cid, ids.lead, buf, "image/png", "png");
  const jpg = async (buf: Buffer) => upload(cid, ids.lead, buf, "image/jpeg", "jpg");
  const wav = async (seconds: number) => upload(cid, ids.lead, silentWav(seconds), "audio/wav", "wav", { duration: seconds });

  const babaPhoto = await img(await portrait("B", "#0E5B58"));
  const homePhoto = await jpg(await scene("garden", "#bfe0f2"));
  const people = [
    { name: "Rudo", relationship: "Daughter", relationship_phrase: "your daughter", phone: "+263 77 000 0001", call_method: "whatsapp", bg: "#b5541c" },
    { name: "Tendai", relationship: "Son", relationship_phrase: "your son", phone: "+263 77 000 0002", call_method: "phone", bg: "#2a78d6" },
    { name: "Mai Demo", relationship: "Wife", relationship_phrase: "your wife", phone: "+263 77 000 0006", call_method: "phone", bg: "#4a3aa7" },
    { name: "Farai", relationship: "Friend", relationship_phrase: "your friend from church", phone: "+263 77 000 0004", call_method: "phone", bg: "#1baf7a" },
  ];
  const peopleRows = [];
  for (const [i, p] of people.entries()) {
    const photo = await img(await portrait(p.name[0], p.bg));
    const voice = await wav(2);
    peopleRows.push({
      circle_id: cid,
      name: p.name,
      relationship: p.relationship,
      relationship_phrase: p.relationship_phrase,
      phone: p.phone,
      whatsapp: p.phone,
      call_method: p.call_method,
      photo_media_id: photo,
      voice_media_id: voice,
      sort_order: i,
    });
  }
  const peopleIds = check(await sb.from("people").insert(peopleRows).select("id, name"), "people") as Array<{ id: string; name: string }>;

  check(
    await sb.from("persons").insert({
      circle_id: cid,
      full_name: "Baba Demo Moyo",
      preferred_name: "Baba",
      date_of_birth: "1958-04-18",
      home_place: "Greendale, Harare",
      home_description: "A house with a big garden and a mango tree. You planted the roses yourself.",
      family_summary: "You are married to Mai Demo. You have two children, Rudo and Tendai, and three grandchildren.",
      work_summary: "You were a mathematics teacher for thirty years. Many of your students still greet you in town.",
      faith: "You are a member of the Methodist church and you love to sing in the choir.",
      proud_moments: "Building the family home. Seeing Rudo graduate as a nurse. Coaching the school football team to the finals.",
      story_intro: "You grew up in Mutare, near the hills. You love tea with milk, football on the radio and old hymns.",
      favourite_things: ["Tea with milk", "Football on the radio", "Old hymns"],
      likes: ["Sitting in the garden", "Sadza with beef stew", "Visits from the grandchildren", "Jazz from the sixties"],
      dislikes: ["Loud television", "Being rushed", "Cold baths"],
      upsets: "Noise and many visitors at once. Being asked if he remembers someone. Late afternoon when the light fades.",
      calms: "Hymns, especially Amazing Grace. A cup of tea. Holding hands. Talking about his teaching days.",
      daily_routine: [
        { time: "07:00", activity: "Wake up and wash" },
        { time: "08:00", activity: "Breakfast and morning tablets" },
        { time: "10:00", activity: "Tea in the garden" },
        { time: "13:00", activity: "Lunch" },
        { time: "15:00", activity: "Rest" },
        { time: "16:30", activity: "Walk around the yard" },
        { time: "18:30", activity: "Supper" },
        { time: "20:00", activity: "Evening tablets and bed" },
      ],
      photo_media_id: babaPhoto,
      home_photo_media_id: homePhoto,
    }),
    "person",
  );

  check(
    await sb.from("person_health").insert({
      circle_id: cid,
      diagnosis: "Alzheimer's disease, moderate stage (demo record)",
      stage: "Moderate",
      hearing: "Wears two hearing aids. Check batteries every morning.",
      vision: "Reading glasses. Finds steps and depth hard to judge.",
      mobility: "Walks alone slowly. Needs a hand on steps.",
      allergies: "None known",
      doctor_name: "Dr Demo",
      doctor_phone: "+263 77 000 0005",
      clinic: "Demo Clinic, Harare",
    }),
    "health",
  );

  check(await sb.from("consents").insert({ circle_id: cid, basis: "family_on_behalf", given_by: ids.lead, given_by_name: "Rudo Demo", relationship: "Daughter", method: "Agreed with Baba, Mai Demo and Tendai at home (demo record)." }), "consent");

  const chapters = check(
    await sb
      .from("life_chapters")
      .insert([
        { circle_id: cid, kind: "childhood", title: "Growing up in Mutare", body: "You grew up near the hills in Mutare with four brothers. You herded cattle after school.", sort_order: 1 },
        { circle_id: cid, kind: "school", title: "School days", body: "You were top of your class in mathematics and played centre forward for the school team.", sort_order: 2 },
        { circle_id: cid, kind: "work", title: "Teaching", body: "You taught mathematics for thirty years in Harare. You bought your first car in 1985.", sort_order: 3 },
        { circle_id: cid, kind: "marriage", title: "Marrying Mai Demo", body: "You married Mai Demo in 1984 at the Methodist church. The choir sang all afternoon.", sort_order: 4 },
        { circle_id: cid, kind: "children", title: "Rudo and Tendai", body: "Rudo was born in 1986 and Tendai in 1989. You taught them both to ride a bicycle.", sort_order: 5 },
        { circle_id: cid, kind: "today", title: "Life today", body: "You live at home in Greendale with Mai Demo. Chipo helps during the day.", sort_order: 6 },
      ])
      .select("id, kind"),
    "chapters",
  ) as Array<{ id: string; kind: string }>;
  const chapterId = (kind: string) => chapters.find((c) => c.kind === kind)!.id;

  const photos: Array<{ kind: Parameters<typeof scene>[0]; sky: string; title: string; caption: string; chapter: string; q: string }> = [
    { kind: "hills", sky: "#cfe7f5", title: "The hills near Mutare", caption: "The hills near where you grew up.", chapter: "childhood", q: "What did you like to do near the hills?" },
    { kind: "school", sky: "#f5e6cf", title: "The school", caption: "The school where you taught mathematics.", chapter: "work", q: "Tell me about your students." },
    { kind: "car", sky: "#dfeef7", title: "First car", caption: "Your first car, bought in 1985.", chapter: "work", q: "Where did you drive to in this car?" },
    { kind: "wedding", sky: "#f3d9d0", title: "Wedding day", caption: "Your wedding day at the Methodist church.", chapter: "marriage", q: "What music did the choir sing?" },
    { kind: "church", sky: "#e4f0dc", title: "The church", caption: "Your church, where you sing in the choir.", chapter: "today", q: "Which hymn do you like best?" },
  ];
  const memoryRows = [];
  for (const p of photos) {
    const media = await jpg(await scene(p.kind, p.sky));
    memoryRows.push({
      circle_id: cid,
      kind: "photo",
      status: "approved",
      title: p.title,
      caption: p.caption,
      prompt_question: p.q,
      media_id: media,
      chapter_id: chapterId(p.chapter),
      use_in_remember: true,
      source: "setup",
      submitted_by: ids.lead,
      approved_by: ids.lead,
      approved_at: new Date().toISOString(),
    });
  }
  const pendingVoice = await wav(3);
  memoryRows.push(
    { circle_id: cid, kind: "written", status: "pending", title: "Choir practice", body: "Baba always sang the bass part of Amazing Grace at choir practice on Thursdays.", source: "upload", submitted_by: ids.friend },
    { circle_id: cid, kind: "voice", status: "pending", title: "Message from Tendai", media_id: pendingVoice, transcript: "Hello Baba, it is Tendai. I will see you on Saturday.", source: "upload", submitted_by: ids.family },
    { circle_id: cid, kind: "message", status: "approved", title: "From Farai", body: "We missed your voice in the choir this week. See you on Sunday.", source: "upload", submitted_by: ids.friend, approved_by: ids.lead, approved_at: new Date().toISOString() },
  );
  check(await sb.from("memories").insert(memoryRows, { defaultToNull: false }), "memories");

  const lists = check(
    await sb
      .from("playlists")
      .insert([
        { circle_id: cid, name: "Favourite hymns", description: "Hymns from the choir", is_calm: true, sort_order: 1 },
        { circle_id: cid, name: "Jazz from the sixties", description: "Music from his youth", is_calm: false, sort_order: 2 },
      ])
      .select("id, name"),
    "playlists",
  ) as Array<{ id: string; name: string }>;
  const tracks = [];
  for (const [i, title] of ["Amazing Grace (sample)", "What a Friend We Have in Jesus (sample)"].entries()) {
    tracks.push({ circle_id: cid, playlist_id: lists[0].id, title, artist: "Demo choir", media_id: await wav(5), sort_order: i });
  }
  for (const [i, title] of ["Evening jazz (sample)", "Township jive (sample)"].entries()) {
    tracks.push({ circle_id: cid, playlist_id: lists[1].id, title, artist: "Demo band", media_id: await wav(5), sort_order: i });
  }
  tracks.push({ circle_id: cid, playlist_id: lists[1].id, title: "A song online (link)", artist: null, media_id: null, external_url: "https://example.com/song", sort_order: 9 });
  check(await sb.from("tracks").insert(tracks, { defaultToNull: false }), "tracks");

  check(
    await sb.from("activity_items").insert([
      { circle_id: cid, kind: "proverb", title: "Family saying", data: { start: "Slowly, slowly", end: "catches the monkey", options: ["gets the bus", "makes the tea"] }, sort_order: 1 },
    ]),
    "activities",
  );

  check(
    await sb.from("reminders").insert([
      { circle_id: cid, kind: "medicine", title: "Morning tablets", message: "It is time for your morning tablets. Chipo will help you.", times: ["08:00"] },
      { circle_id: cid, kind: "water", title: "Drink of water", times: ["10:00", "15:00"] },
      { circle_id: cid, kind: "meal", title: "Lunch", message: "It is time for lunch.", times: ["13:00"] },
      { circle_id: cid, kind: "medicine", title: "Evening tablets", times: ["20:00"] },
    ], { defaultToNull: false }),
    "reminders",
  );

  check(
    await sb.from("schedule_events").insert([
      { circle_id: cid, kind: "visit", title: "Tendai visits", visitor_name: "Tendai", starts_at: at(0, 16), ends_at: at(0, 18), person_ref_id: peopleIds.find((p) => p.name === "Tendai")?.id, created_by: ids.lead },
      { circle_id: cid, kind: "appointment", title: "Memory clinic review", location: "Demo Clinic, Harare", starts_at: at(3, 10), ends_at: at(3, 11), created_by: ids.lead },
      { circle_id: cid, kind: "visit", title: "Farai visits after church", visitor_name: "Farai", starts_at: at(2, 11), created_by: ids.lead },
    ], { defaultToNull: false }),
    "events",
  );

  check(
    await sb.from("rota_shifts").insert([
      { circle_id: cid, member_id: memberId("carer"), carer_name: "Chipo Demo", phone: "+263 77 000 0003", starts_at: at(0, 7), ends_at: at(0, 23, 59), created_by: ids.lead },
      { circle_id: cid, member_id: memberId("carer"), carer_name: "Chipo Demo", phone: "+263 77 000 0003", starts_at: at(1, 7), ends_at: at(1, 17), created_by: ids.lead },
      { circle_id: cid, member_id: memberId("family"), carer_name: "Tendai Demo", phone: "+263 77 000 0002", starts_at: at(1, 17), ends_at: at(1, 22), created_by: ids.lead },
    ]),
    "rota",
  );

  const meds = check(
    await sb
      .from("medications")
      .insert([
        { circle_id: cid, name: "Memory tablet (sample)", dose: "1 tablet", form: "Tablet", times: ["08:00"], instructions: "Take with breakfast (demo label).", prescriber: "Dr Demo", created_by: ids.lead },
        { circle_id: cid, name: "Blood pressure tablet (sample)", dose: "1 tablet", form: "Tablet", times: ["08:00", "20:00"], instructions: "Demo label text.", prescriber: "Dr Demo", created_by: ids.lead },
      ])
      .select("id, times"),
    "medications",
  ) as Array<{ id: string; times: string[] }>;

  const logs = [];
  const diary = [];
  for (let d = -14; d <= -1; d++) {
    for (const med of meds) {
      for (const time of med.times) {
        const [hh] = time.split(":").map(Number);
        const roll = (d * 7 + hh) % 11;
        logs.push({
          circle_id: cid,
          medication_id: med.id,
          scheduled_for: at(d, hh),
          status: roll === 0 ? "missed" : roll === 5 ? "refused" : "given",
          logged_by: ids.carer,
          logged_at: at(d, hh, 20),
        });
      }
    }
    const wave = (n: number) => 1 + ((Math.abs(d) * n) % 5);
    diary.push(
      { circle_id: cid, entry_date: isoDay(d), kind: "sleep", score: wave(3), note: wave(3) < 3 ? "Up twice in the night." : "Slept well.", logged_by: ids.carer },
      { circle_id: cid, entry_date: isoDay(d), kind: "mood", score: wave(2), note: wave(2) < 3 ? "Restless in the late afternoon." : "Cheerful, sang hymns.", logged_by: ids.carer },
      { circle_id: cid, entry_date: isoDay(d), kind: "eating", score: wave(4), logged_by: ids.carer },
      { circle_id: cid, entry_date: isoDay(d), kind: "drinking", score: wave(5), logged_by: ids.carer },
    );
  }
  diary.push({ circle_id: cid, entry_date: isoDay(-3), kind: "incident", note: "Tried to leave the gate at 17:30 saying he had to get to school. Calmed with tea and hymns.", logged_by: ids.carer });
  check(await sb.from("medication_logs").insert(logs), "medicine logs");
  check(await sb.from("diary_entries").insert(diary, { defaultToNull: false }), "diary");

  check(
    await sb.from("behaviour_logs").insert([
      { circle_id: cid, occurred_at: at(-3, 17, 30), before_text: "Sun going down, visitors arriving", behaviour_text: "Tried to leave the gate, said he had to get to school", helped_text: "Talked about his teaching days, cup of tea", intensity: 3, triggers: ["evening", "visitors"], logged_by: ids.carer },
      { circle_id: cid, occurred_at: at(-6, 18, 0), before_text: "Television loud", behaviour_text: "Shouted and covered his ears", helped_text: "Turned off the television, played hymns", intensity: 3, triggers: ["noise", "evening"], logged_by: ids.carer },
      { circle_id: cid, occurred_at: at(-9, 9, 0), before_text: "Bath time", behaviour_text: "Refused to wash", helped_text: "Waited and tried again after tea", intensity: 2, triggers: ["bathing"], logged_by: ids.carer },
      { circle_id: cid, occurred_at: at(-11, 17, 0), before_text: "Had not eaten since breakfast", behaviour_text: "Restless and pacing", helped_text: "A snack and a walk around the yard", intensity: 2, triggers: ["hunger", "evening"], logged_by: ids.family },
    ]),
    "behaviour",
  );

  const token = createHash("sha256").update(`${cid}:demo`).digest("base64url").slice(0, 24);
  check(
    await sb.from("emergency_cards").insert({
      circle_id: cid,
      token,
      active: true,
      first_name: "Baba",
      critical_notes: "Hard of hearing, please speak clearly and face him. Speaks Shona and English.",
      contacts: [
        { name: "Rudo", relationship: "Daughter", phone: "+263 77 000 0001" },
        { name: "Tendai", relationship: "Son", phone: "+263 77 000 0002" },
      ],
    }),
    "emergency card",
  );

  const missingPhoto = await upload(cid, ids.lead, await portrait("B", "#0E5B58"), "image/png", "png", { sensitive: true });
  check(
    await sb.from("missing_packs").insert({
      circle_id: cid,
      photo_media_id: missingPhoto,
      description: "Tall, slim, grey hair, walks slowly, wears reading glasses and two hearing aids.",
      clothes_today: "Brown jersey, grey trousers, black shoes.",
      clothes_updated_at: new Date().toISOString(),
      usual_places: "The Methodist church on the main road. The shops at the corner. His old school.",
      gps_notes: "No GPS watch yet (demo).",
    }),
    "missing pack",
  );

  const pinHash = createHash("sha256").update(`ndini:${cid}:${DEMO_PIN}`).digest("hex");
  check(await sb.from("companion_settings").insert({ circle_id: cid, pin_hash: pinHash }), "companion settings");
  const modules = ["companion", "memory_inbox", "schedule", "medicines", "diary", "doctor_summary", "weekly_update", "wellbeing", "guidance", "safety", "ai"];
  check(await sb.from("feature_flags").insert(modules.map((module) => ({ circle_id: cid, module, enabled: true }))), "flags");
  check(
    await sb.from("circles").update({
      setup_progress: { identity: "done", people: "done", chapters: "done", likes: "done", routine: "done", moods: "done", health: "done", emergency: "done", companion: "done" },
    }).eq("id", cid),
    "setup progress",
  );

  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  check(
    await sb.from("wellbeing_checkins").insert({ circle_id: cid, user_id: ids.carer, week_start: monday.toISOString().slice(0, 10), answers: [2, 1, 2, 1, 2], total: 8, shared: true }),
    "wellbeing",
  );

  console.log("Demo circle ready.");
  console.log(`  Circle id: ${cid}`);
  console.log(`  Emergency page: /e/${token}`);
  console.log(`  Companion PIN: ${DEMO_PIN}`);
  console.log("  Sign in with any of:", Object.values(DEMO_USERS).map((u) => u.email).join(", "));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
