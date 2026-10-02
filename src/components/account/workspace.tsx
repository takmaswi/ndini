"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { ArrowUpRight, CalendarDays, Check, CheckCircle2, ChevronRight, Circle, ClipboardList, Images, LogOut, NotebookPen, Pill, Plus, Settings, Trash2, UsersRound } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Brand } from "@/components/logo";
import { en } from "@/i18n/en";
import { interpolate } from "@/i18n";
import { errorMessage, forgetSession, isLeaving, useSession } from "@/lib/account/session";
import "@/components/demo/family.css";

const a = en.account;

export type Item = { id: Id<"items">; kind: "note" | "event" | "person" | "memory" | "medicine"; title: string; body: string; time: string; done: boolean; author: string; sample: boolean; createdAt: number };
export type CircleData = { user: { name: string; email: string }; circle: { personName: string; role: string; companionSeen: boolean }; items: Item[] };

const sections = [
  { section: "today", href: "/app", label: a.navToday, Icon: CalendarDays },
  { section: "diary", href: "/app/diary", label: a.navDiary, Icon: NotebookPen },
  { section: "memories", href: "/app/memories", label: a.navMemories, Icon: Images },
  { section: "people", href: "/app/people", label: a.navPeople, Icon: UsersRound },
  { section: "care", href: "/app/care", label: a.navCare, Icon: ClipboardList },
  { section: "settings", href: "/app/settings", label: a.navSettings, Icon: Settings },
] as const;

export const SECTIONS = sections.map((item) => item.section).filter((item) => item !== "today");

/** Loads the signed in circle, sending visitors without a session to sign in. */
export function useCircle(): { data: CircleData | undefined; token: string } {
  const router = useRouter();
  const { token, ready, available, setToken } = useSession();
  const data = useQuery(api.circle.get, available && token ? { token } : "skip") as CircleData | null | undefined;
  useEffect(() => {
    if (!ready || isLeaving()) return;
    if (!available || !token) { router.replace("/signin"); return; }
    if (data === null) { setToken(""); router.replace("/signin"); }
  }, [ready, available, token, data, router, setToken]);
  return { data: data ?? undefined, token };
}

export function Loading(): ReactElement {
  return <div className="account-loading" role="status"><Brand size="md" /><p>{a.loading}</p></div>;
}

export function useSignOut(): () => Promise<void> {
  const { token } = useSession();
  const signOut = useMutation(api.accounts.signOut);
  return async () => {
    forgetSession();
    try { await signOut({ token }); } catch { /* the session is cleared locally either way */ }
    window.location.replace("/");
  };
}

function formatTime(time: string): string {
  return time || "";
}

function sortEvents(items: Item[]): Item[] {
  return items.filter((item) => item.kind === "event").sort((x, y) => (x.time || "99").localeCompare(y.time || "99"));
}

export function guideProgress(data: CircleData): Record<string, boolean> {
  const own = data.items.filter((item) => !item.sample);
  return {
    note: own.some((item) => item.kind === "note"),
    event: data.items.some((item) => item.kind === "event" && item.done),
    memory: data.items.some((item) => item.kind === "memory" && item.done),
    companion: data.circle.companionSeen,
  };
}

function Feedback({ error, message }: { error: string; message: string }): ReactElement {
  return <div aria-live="polite">{error ? <p className="account-error" role="alert">{error}</p> : message ? <p className="family-form-feedback" role="status"><Check size={17} aria-hidden="true" />{message}</p> : null}</div>;
}

function useAction(): { busy: boolean; error: string; message: string; run: (work: () => Promise<unknown>, done?: string) => Promise<boolean> } {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function run(work: () => Promise<unknown>, done = ""): Promise<boolean> {
    setBusy(true); setError(""); setMessage("");
    try { await work(); setMessage(done); return true; }
    catch (caught) { setError(errorMessage(caught, en.app.somethingWrong)); return false; }
    finally { setBusy(false); }
  }
  return { busy, error, message, run };
}

function RemoveButton({ id, label }: { id: Id<"items">; label: string }): ReactElement {
  const { token } = useSession();
  const remove = useMutation(api.circle.remove);
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <button type="button" className="account-icon-button" onClick={() => setConfirming(true)} aria-label={`${a.remove}: ${label}`}><Trash2 size={17} aria-hidden="true" /></button>;
  return <span className="account-confirm"><span>{a.removeConfirm}</span><button type="button" className="family-button family-button-secondary account-small-button" onClick={() => void remove({ token, id })}>{a.remove}</button><button type="button" className="account-link-button" onClick={() => setConfirming(false)}>{a.cancel}</button></span>;
}

function Sample({ item }: { item: Item }): ReactElement | null {
  return item.sample ? <span className="account-tag">{a.sampleTag}</span> : null;
}

function Guide({ data }: { data: CircleData }): ReactElement {
  const progress = guideProgress(data);
  const finished = Object.values(progress).every(Boolean);
  const count = Object.values(progress).filter(Boolean).length;
  return (
    <section className="account-guide" aria-labelledby="guide-heading">
      <div className="account-guide-head"><h2 id="guide-heading">{a.guideTitle}</h2><span>{count} / 4</span></div>
      <p>{finished ? a.guideDone : a.guideIntro}</p>
      <ol>{a.guideSteps.map((step) => {
        const done = progress[step.key];
        const href = step.href ? `/app/${step.href}` : "#plan";
        return <li key={step.key} className={done ? "is-done" : undefined}>{done ? <CheckCircle2 size={21} aria-hidden="true" /> : <Circle size={21} aria-hidden="true" />}<Link href={href}>{step.title}<span className="sr-only">{done ? ` (${a.doneLabel})` : ""}</span></Link></li>;
      })}</ol>
    </section>
  );
}

function Plan({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const setDone = useMutation(api.circle.setDone);
  const add = useMutation(api.circle.add);
  const action = useAction();
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [open, setOpen] = useState(false);
  const events = sortEvents(data.items);
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (await action.run(() => add({ token, kind: "event", title, body: "", time }), a.saved)) { setTitle(""); setTime(""); setOpen(false); }
  }
  return (
    <section className="family-timeline" id="plan" aria-labelledby="plan-heading">
      <div className="family-section-title"><h2 id="plan-heading">{a.planTitle}</h2></div>
      {events.length === 0 && <p className="account-empty">{a.planEmpty}</p>}
      <ol>{events.map((item) => <li key={item.id}>
        <time>{formatTime(item.time)}</time>{item.done ? <CheckCircle2 size={21} aria-hidden="true" /> : <CalendarDays size={21} aria-hidden="true" />}
        <div>
          <h3>{item.title} <Sample item={item} /></h3>{item.body && <p>{item.body}</p>}
          <div className="account-row-actions">
            {item.done ? <><span className="family-state"><Check size={16} aria-hidden="true" />{a.doneLabel}</span><button type="button" className="account-link-button" onClick={() => void setDone({ token, id: item.id, done: false })}>{a.markNotDone}</button></>
              : <button type="button" className="family-button family-button-secondary account-small-button" onClick={() => void setDone({ token, id: item.id, done: true })}>{a.markDone}</button>}
            <RemoveButton id={item.id} label={item.title} />
          </div>
        </div>
      </li>)}</ol>
      {open ? <form className="account-form account-inline-form" onSubmit={submit}>
        <div className="account-field account-field-wide"><label htmlFor="event-title">{a.eventTitle}</label><input id="event-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="account-field"><label htmlFor="event-time">{a.eventTime}</label><input id="event-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <div className="family-actions"><button className="family-button" type="submit" disabled={action.busy || !title.trim()}>{a.addEvent}</button><button type="button" className="family-button family-button-secondary" onClick={() => setOpen(false)}>{a.cancel}</button></div>
      </form> : <button type="button" className="family-button family-button-secondary account-add" onClick={() => setOpen(true)}><Plus size={17} aria-hidden="true" />{a.addEvent}</button>}
      <Feedback error={action.error} message={action.message} />
    </section>
  );
}

function Today({ data }: { data: CircleData }): ReactElement {
  const latest = data.items.find((item) => item.kind === "note");
  const name = data.circle.personName;
  return (
    <>
      <Guide data={data} />
      <div className="family-today-grid">
        <Plan data={data} />
        <aside className="family-handover" aria-labelledby="handover-heading">
          <p className="family-eyebrow">{a.latestNote}</p>
          {latest ? <><h2 id="handover-heading">{latest.title || interpolate(a.byLine, { name: latest.author })}</h2><p className="family-note-text">{latest.body}</p></> : <><h2 id="handover-heading">{a.noNotes}</h2></>}
          <Link className="family-text-link" href="/app/diary">{a.readDiary}<ChevronRight size={17} aria-hidden="true" /></Link>
          <div className="family-companion-teaser"><h3>{a.openCompanion}</h3><p>{interpolate(a.companionHint, { name })}</p><Link className="family-button family-button-secondary" href="/app/companion">{a.openCompanion}<ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        </aside>
      </div>
    </>
  );
}

function Diary({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const add = useMutation(api.circle.add);
  const action = useAction();
  const [note, setNote] = useState("");
  const notes = data.items.filter((item) => item.kind === "note");
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (await action.run(() => add({ token, kind: "note", title: "", body: note, time: "" }), a.saved)) setNote("");
  }
  return (
    <section className="family-page-section" aria-labelledby="diary-heading">
      <p className="family-eyebrow">{a.navDiary}</p><h2 id="diary-heading">{a.diaryIntro}</h2>
      <form className="family-note-form" onSubmit={submit}>
        <label htmlFor="note">{a.noteLabel}</label><p>{a.notePlaceholder}</p>
        <textarea id="note" value={note} maxLength={1000} rows={5} onChange={(e) => setNote(e.target.value)} />
        <div className="family-note-form-footer"><span>{note.length} / 1000</span><button className="family-button" type="submit" disabled={action.busy || !note.trim()}><NotebookPen size={18} aria-hidden="true" />{a.noteSave}</button></div>
        <Feedback error={action.error} message={action.message} />
      </form>
      <div className="family-diary-notes"><h3>{a.notesHeading}</h3>
        {notes.length === 0 && <p className="account-empty">{a.noNotes}</p>}
        {notes.map((item) => <article className="family-diary-entry" key={item.id}>
          <div><span>{item.sample ? a.sampleTag : interpolate(a.byLine, { name: item.author })}</span><span className="account-entry-meta"><time>{new Date(item.createdAt).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time><RemoveButton id={item.id} label={item.title || item.body.slice(0, 30)} /></span></div>
          {item.title && <h4 className="account-entry-title">{item.title}</h4>}<p className="family-note-text">{item.body}</p>
        </article>)}
      </div>
    </section>
  );
}

function Memories({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const add = useMutation(api.circle.add);
  const setDone = useMutation(api.circle.setDone);
  const action = useAction();
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const memories = data.items.filter((item) => item.kind === "memory");
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (await action.run(() => add({ token, kind: "memory", title, body: story, time: "" }), a.saved)) { setTitle(""); setStory(""); }
  }
  return (
    <section className="family-page-section" aria-labelledby="memories-heading">
      <p className="family-eyebrow">{a.navMemories}</p><h2 id="memories-heading">{a.memoriesIntro}</h2>
      <p className="family-page-disclosure">{a.memoryHelp}</p>
      <div className="account-cards">{memories.map((item) => <article key={item.id} className="account-card">
        <p className={item.done ? "family-state" : "account-waiting"}>{item.done && <Check size={16} aria-hidden="true" />}{item.done ? a.memoryShown : a.memoryWaiting}</p>
        <h3>{item.title} <Sample item={item} /></h3><p className="family-note-text">{item.body}</p>
        <div className="account-row-actions">
          <button type="button" className={item.done ? "family-button family-button-secondary account-small-button" : "family-button account-small-button"} onClick={() => void setDone({ token, id: item.id, done: !item.done })}>{item.done ? a.hide : a.approve}</button>
          {item.done && <Link className="family-text-link" href="/app/companion">{a.openCompanion}<ArrowUpRight size={16} aria-hidden="true" /></Link>}
          <RemoveButton id={item.id} label={item.title} />
        </div>
      </article>)}</div>
      <form className="account-form" onSubmit={submit}>
        <h3>{a.memoryAdd}</h3>
        <div className="account-field"><label htmlFor="memory-title">{a.memoryTitle}</label><input id="memory-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="account-field"><label htmlFor="memory-story">{a.memoryStory}</label><textarea id="memory-story" rows={4} maxLength={1000} value={story} onChange={(e) => setStory(e.target.value)} /></div>
        <button className="family-button" type="submit" disabled={action.busy || !title.trim()}><Plus size={17} aria-hidden="true" />{a.memoryAdd}</button>
        <Feedback error={action.error} message={action.message} />
      </form>
    </section>
  );
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function People({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const add = useMutation(api.circle.add);
  const action = useAction();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const people = data.items.filter((item) => item.kind === "person");
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (await action.run(() => add({ token, kind: "person", title: name, body: role, time: "" }), a.saved)) { setName(""); setRole(""); }
  }
  return (
    <section className="family-page-section" aria-labelledby="people-heading">
      <p className="family-eyebrow">{a.navPeople}</p><h2 id="people-heading">{interpolate(a.peopleIntro, { name: data.circle.personName })}</h2>
      {people.length === 0 && <p className="account-empty">{a.noPeople}</p>}
      <ul className="account-people">{people.map((item) => <li key={item.id}><span className="account-avatar" aria-hidden="true">{initials(item.title)}</span><div><h3>{item.title}</h3><p>{item.body}</p></div><RemoveButton id={item.id} label={item.title} /></li>)}</ul>
      <form className="account-form" onSubmit={submit}>
        <h3>{a.personAdd}</h3>
        <div className="account-field"><label htmlFor="person-name">{a.personNameLabel}</label><input id="person-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="account-field"><label htmlFor="person-role">{a.personRole}</label><input id="person-role" maxLength={120} placeholder={a.personRolePlaceholder} value={role} onChange={(e) => setRole(e.target.value)} /></div>
        <button className="family-button" type="submit" disabled={action.busy || !name.trim()}><Plus size={17} aria-hidden="true" />{a.personAdd}</button>
        <Feedback error={action.error} message={action.message} />
      </form>
    </section>
  );
}

function CarePlan({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const add = useMutation(api.circle.add);
  const setDone = useMutation(api.circle.setDone);
  const action = useAction();
  const [name, setName] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const medicines = data.items.filter((item) => item.kind === "medicine").sort((x, y) => (x.time || "99").localeCompare(y.time || "99"));
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (await action.run(() => add({ token, kind: "medicine", title: name, body: notes, time }), a.saved)) { setName(""); setTime(""); setNotes(""); }
  }
  return (
    <section className="family-page-section" aria-labelledby="care-heading">
      <p className="family-eyebrow">{a.navCare}</p><h2 id="care-heading">{a.careIntro}</h2>
      {medicines.length === 0 && <p className="account-empty">{a.noMedicines}</p>}
      {medicines.map((item) => <article key={item.id} className="family-care-medicine"><Pill size={29} aria-hidden="true" /><div>
        <p className="family-eyebrow">{item.time}</p><h3>{item.title} <Sample item={item} /></h3>{item.body && <p>{item.body}</p>}
        <div className="account-row-actions">
          {item.done ? <><span className="family-state"><Check size={16} aria-hidden="true" />{a.taken}</span><button type="button" className="account-link-button" onClick={() => void setDone({ token, id: item.id, done: false })}>{a.markNotDone}</button></>
            : <button type="button" className="family-button account-small-button" onClick={() => void setDone({ token, id: item.id, done: true })}>{a.markTaken}</button>}
          <RemoveButton id={item.id} label={item.title} />
        </div>
      </div></article>)}
      <form className="account-form" onSubmit={submit}>
        <h3>{a.medicineAdd}</h3>
        <div className="account-field"><label htmlFor="medicine-name">{a.medicineName}</label><input id="medicine-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="account-field"><label htmlFor="medicine-time">{a.medicineTime}</label><input id="medicine-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <div className="account-field"><label htmlFor="medicine-notes">{a.medicineNotes} <span className="account-optional">({a.optional})</span></label><input id="medicine-notes" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <button className="family-button" type="submit" disabled={action.busy || !name.trim()}><Plus size={17} aria-hidden="true" />{a.medicineAdd}</button>
        <Feedback error={action.error} message={action.message} />
      </form>
    </section>
  );
}

function SettingsSection({ data }: { data: CircleData }): ReactElement {
  const { token } = useSession();
  const rename = useMutation(api.circle.rename);
  const startOver = useMutation(api.circle.startOver);
  const signOut = useSignOut();
  const renameAction = useAction();
  const resetAction = useAction();
  const [name, setName] = useState(data.circle.personName);
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="family-page-section" aria-labelledby="settings-heading">
      <p className="family-eyebrow">{a.navSettings}</p><h2 id="settings-heading">{a.settingsIntro}</h2>
      <form className="account-form" onSubmit={(event) => { event.preventDefault(); void renameAction.run(() => rename({ token, personName: name }), a.saved); }}>
        <div className="account-field"><label htmlFor="rename">{a.rename}</label><input id="rename" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <button className="family-button" type="submit" disabled={renameAction.busy || !name.trim()}>{a.renameSave}</button>
        <Feedback error={renameAction.error} message={renameAction.message} />
      </form>
      <div className="account-form">
        <h3>{a.startOver}</h3><p className="account-muted">{a.startOverBody}</p>
        {confirming ? <div className="family-actions"><button type="button" className="family-button" onClick={() => { setConfirming(false); void resetAction.run(() => startOver({ token }), a.startOverDone); }}>{a.startOverConfirm}</button><button type="button" className="family-button family-button-secondary" onClick={() => setConfirming(false)}>{a.cancel}</button></div>
          : <button type="button" className="family-button family-button-secondary" onClick={() => setConfirming(true)}>{a.startOver}</button>}
        <Feedback error={resetAction.error} message={resetAction.message} />
      </div>
      <div className="account-form">
        <h3>{a.signOut}</h3><p className="account-muted">{a.signedInAs} {data.user.email}</p>
        <button type="button" className="family-button family-button-secondary" onClick={() => void signOut()}><LogOut size={17} aria-hidden="true" />{a.signOut}</button>
      </div>
    </section>
  );
}

function TopBar({ data }: { data: CircleData }): ReactElement {
  const signOut = useSignOut();
  return (
    <div className="family-notice account-topbar"><div className="family-notice-line">
      <p><span>{a.signedInAs} <strong>{data.user.name}</strong></span></p>
      <div className="account-topbar-actions"><Link className="account-link-button" href="/">{en.tour.home}</Link><button type="button" className="family-reset" onClick={() => void signOut()}><LogOut size={15} aria-hidden="true" />{a.signOut}</button></div>
    </div></div>
  );
}

function Frame({ data, section, children }: { data: CircleData; section: string; children: ReactNode }): ReactElement {
  const name = data.circle.personName;
  const today = new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="family-shell">
      <a className="family-skip" href="#family-main">{en.demoFamily.skip}</a>
      <TopBar data={data} />
      <div className="family-layout">
        <aside className="family-sidebar">
          <Link className="family-brand account-brand" href="/app" aria-label={en.app.name}><Brand size="sm" /></Link>
          <div className="family-circle"><p className="family-eyebrow">{a.workspace}</p><strong>{interpolate(a.circleOf, { name })}</strong></div>
          <nav className="family-nav" aria-label={en.demoFamily.navigation}>{sections.map(({ section: item, href, label, Icon }) => <Link key={item} href={href} aria-current={section === item ? "page" : undefined}><Icon size={19} aria-hidden="true" /><span>{label}</span></Link>)}</nav>
          <div className="family-sidebar-companion"><Link href="/app/companion">{a.openCompanion}<ArrowUpRight size={19} aria-hidden="true" /></Link><p>{interpolate(a.companionHint, { name })}</p></div>
        </aside>
        <main id="family-main" className="family-main" tabIndex={-1} aria-labelledby="family-heading">
          <header className="family-header"><div className="family-person-heading"><span className="account-avatar account-avatar-large" aria-hidden="true">{initials(name)}</span><div><p className="family-eyebrow">{today}</p><h1 id="family-heading">{interpolate(a.dayOf, { name })}</h1></div></div></header>
          {children}
        </main>
      </div>
    </div>
  );
}

export function Workspace({ section = "today" }: { section?: string }): ReactElement {
  const { data } = useCircle();
  if (!data) return <Loading />;
  const body = section === "diary" ? <Diary data={data} /> : section === "memories" ? <Memories data={data} /> : section === "people" ? <People data={data} /> : section === "care" ? <CarePlan data={data} /> : section === "settings" ? <SettingsSection data={data} /> : <Today data={data} />;
  return <Frame data={data} section={section}>{body}</Frame>;
}
