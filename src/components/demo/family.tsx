"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactElement } from "react";
import { ArrowUpRight, CalendarDays, Check, ChevronRight, ClipboardList, Clock3, Heart, Images, Leaf, NotebookPen, Pill, RotateCcw, ShieldCheck, UsersRound } from "lucide-react";
import { useDemo } from "@/components/demo/provider";
import { Brand } from "@/components/logo";
import { TourBanner, TourStep } from "./tour";
import { demoFamily as copy } from "@/i18n/demo-family";
import "./family.css";

const navigation = [
  { section: "today", href: "/demo", label: copy.today, Icon: CalendarDays },
  { section: "diary", href: "/demo/diary", label: copy.diary, Icon: NotebookPen },
  { section: "memories", href: "/demo/memories", label: copy.memories, Icon: Images },
  { section: "people", href: "/demo/people", label: copy.people, Icon: UsersRound },
  { section: "care", href: "/demo/care", label: copy.care, Icon: ClipboardList },
] as const;

function DemoNotice(): ReactElement {
  const { reset, storageAvailable } = useDemo();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const resetButton = useRef<HTMLButtonElement>(null);
  function finishReset(): void {
    reset();
    setConfirming(false);
    setMessage(copy.resetDone);
    resetButton.current?.focus();
  }
  return (
    <div className="family-notice">
      <div className="family-notice-line">
        <p><ShieldCheck size={17} aria-hidden="true" /><strong>{copy.demoLabel}</strong><span>{copy.demoDisclosure}</span></p>
        <button ref={resetButton} className="family-reset" type="button" aria-expanded={confirming} aria-controls="demo-reset-confirmation" onClick={() => { setConfirming(!confirming); setMessage(""); }}><RotateCcw size={15} aria-hidden="true" />{copy.reset}</button>
      </div>
      {confirming && <div id="demo-reset-confirmation" className="family-reset-confirm"><p>{copy.resetQuestion}</p><div className="family-actions"><button className="family-button" type="button" onClick={finishReset}>{copy.resetConfirm}</button><button className="family-button family-button-secondary" type="button" onClick={() => { setConfirming(false); resetButton.current?.focus(); }}>{copy.resetCancel}</button></div></div>}
      <div aria-live="polite">{message && <p className="family-notice-message">{message}</p>}</div>
      {!storageAvailable && <p className="family-storage" role="alert">{copy.storageUnavailable}</p>}
    </div>
  );
}

function FamilySidebar({ section }: { section: string }): ReactElement {
  return (
    <aside className="family-sidebar">
      <Link className="family-brand account-brand" href="/" aria-label={copy.brand}><Brand size="sm" /></Link>
      <div className="family-circle"><p className="family-eyebrow">{copy.familySpace}</p><strong>{copy.sampleCircle}</strong><span>{copy.sampleCircleDetail}</span></div>
      <nav className="family-nav" aria-label={copy.navigation}>{navigation.map(({ section: item, href, label, Icon }) => <Link key={item} href={href} aria-current={section === item ? "page" : undefined}><Icon size={19} aria-hidden="true" /><span>{label}</span></Link>)}</nav>
      <div className="family-sidebar-companion"><Link href="/demo/companion">{copy.companion}<ArrowUpRight size={19} aria-hidden="true" /></Link><p>{copy.companionDescription}</p></div>
    </aside>
  );
}

function PersonHeader(): ReactElement {
  return (
    <header className="family-header">
      <div className="family-person-heading"><Image unoptimized className="family-header-photo" src="/images/demo/david.webp" alt={copy.davidAlt} width={96} height={96} /><div><p className="family-eyebrow">{copy.date}<span>{copy.dateNote}</span></p><h1 id="family-heading">{copy.heading}</h1></div></div>
      <Link href="/demo/people" className="family-duty"><Image unoptimized src="/images/demo/sarah.webp" alt="" width={44} height={44} /><span><strong>{copy.onDuty}</strong><small>{copy.onDutyTime}</small></span><ChevronRight size={17} aria-hidden="true" /></Link>
    </header>
  );
}

function Timeline(): ReactElement {
  const { state, dispatch } = useDemo();
  const visitStatus = useRef<HTMLParagraphElement>(null);
  const completing = useRef(false);
  useEffect(() => {
    if (state.visitDone && completing.current) {
      visitStatus.current?.focus();
      completing.current = false;
    }
  }, [state.visitDone]);
  return (
    <section className="family-timeline" aria-labelledby="timeline-heading">
      <div className="family-section-title"><h2 id="timeline-heading">{copy.timeline}</h2><span>{copy.timelineNote}</span></div>
      <ol>
        <li><time>{copy.morningTime}</time><Pill size={21} aria-hidden="true" /><div><h3>{copy.morningTitle}</h3><p>{copy.morningDescription}</p>{state.medicineDone && <span className="family-state"><Check size={16} aria-hidden="true" />{copy.medicineTaken}</span>}</div></li>
        <li><time>{copy.gardenTime}</time><Leaf size={21} aria-hidden="true" /><div><h3>{copy.gardenTitle}</h3><p>{copy.gardenDescription}</p></div></li>
        <li className="family-timeline-visit"><time>{copy.visitTime}</time><UsersRound size={21} aria-hidden="true" /><div><h3>{copy.visitTitle}</h3><p>{copy.visitDescription}</p>{state.visitDone ? <p ref={visitStatus} tabIndex={-1} className="family-state" role="status"><Check size={16} aria-hidden="true" />{copy.visitComplete}</p> : <button type="button" className="family-button family-button-secondary" onClick={() => {completing.current=true;dispatch({type:"visit"});}}>{copy.visitButton}</button>}<small>{copy.visitDisclosure}</small></div></li>
        <li><time>{copy.eveningTime}</time><Heart size={21} aria-hidden="true" /><div><h3>{copy.eveningTitle}</h3><p>{copy.eveningDescription}</p></div></li>
      </ol>
    </section>
  );
}

function Today(): ReactElement {
  const { state } = useDemo();
  const recent = state.notes[0];
  return (
    <>
      <section className="family-day-intro" aria-labelledby="day-intro-heading"><div><p className="family-eyebrow">{copy.welcome}</p><h2 id="day-intro-heading">{state.visitDone ? copy.visitCompleteHint : copy.visitTitle}</h2><p>{copy.daySummary}</p><div className="family-next-visit"><Clock3 size={19} aria-hidden="true" /><span>{state.visitDone ? copy.visitComplete : `${copy.nextVisit} ${copy.visitTime}`}</span></div></div><figure><Image unoptimized src="/images/demo/family.webp" alt={copy.familyAlt} width={1672} height={941} sizes="(max-width: 720px) 100vw, 440px" /><figcaption>{copy.familyCaption}</figcaption></figure></section>
      <div className="family-today-grid"><Timeline /><aside className="family-handover" aria-labelledby="handover-heading"><p className="family-eyebrow">{copy.recentNote}</p><h2 id="handover-heading">{recent ? `${copy.localNoteLabel} ${recent.time}` : copy.sampleNoteLabel}</h2><p className="family-note-text">{recent?.text ?? copy.sampleNote}</p><Link className="family-text-link" href="/demo/diary">{copy.readDiary}<ChevronRight size={17} aria-hidden="true" /></Link><div className="family-companion-teaser"><h3>{copy.companionShort}</h3><p>{copy.companionDescription}</p><Link className="family-button family-button-secondary" href="/demo/companion">{copy.companionShort}<ArrowUpRight size={17} aria-hidden="true" /></Link></div></aside></div>
    </>
  );
}

function Diary(): ReactElement {
  const { state, dispatch } = useDemo();
  const [note, setNote] = useState("");
  const [savedText, setSavedText] = useState<string | null>(null);
  const isFull = state.notes.length >= 50;
  const saved = savedText !== null && state.notes.some((entry) => entry.text === savedText);
  function saveNote(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const text = note.trim();
    if (!text || text.length > 1000 || isFull) return;
    dispatch({ type: "note", text });
    setNote("");
    setSavedText(text);
  }
  return (
    <section className="family-page-section" aria-labelledby="diary-heading"><p className="family-eyebrow">{copy.diary}</p><h2 id="diary-heading">{copy.diaryIntro}</h2><form className="family-note-form" onSubmit={saveNote}><label htmlFor="demo-note">{copy.noteLabel}</label><p id="demo-note-hint">{copy.noteHint}</p><textarea id="demo-note" name="demo-note" value={note} maxLength={1000} rows={5} placeholder={copy.notePlaceholder} aria-describedby="demo-note-hint demo-note-count" onChange={(event) => { setNote(event.target.value); setSavedText(null); }} /><div className="family-note-form-footer"><span id="demo-note-count">{note.length} {copy.noteCharacterSuffix}</span><button className="family-button" type="submit" disabled={!note.trim() || isFull}><NotebookPen size={18} aria-hidden="true" />{copy.noteSave}</button></div>{isFull && <p className="family-form-feedback" role="alert">{copy.noteCapacity}</p>}{saved && <p className="family-form-feedback" role="status"><Check size={18} aria-hidden="true" /><span><strong>{copy.noteSaved}</strong> {copy.noteSavedDetail}</span></p>}</form><div className="family-diary-notes"><h3>{copy.notesHeading}</h3>{state.notes.map((entry) => <article className="family-diary-entry" key={entry.id}><div><span>{copy.newNoteAuthor}</span><time>{entry.time}</time></div><p className="family-note-text">{entry.text}</p></article>)}<article className="family-diary-entry family-diary-sample"><div><span>{copy.sampleNoteAuthor}</span><time>{copy.sampleNoteTime}</time></div><p>{copy.sampleNote}</p></article></div></section>
  );
}

function Memories(): ReactElement {
  const { state, dispatch } = useDemo();
  const companionLink = useRef<HTMLAnchorElement>(null);
  const approving = useRef(false);
  useEffect(() => {
    if (!state.approved || !approving.current) return;
    companionLink.current?.focus();
    approving.current = false;
  }, [state.approved]);
  return (
    <section className="family-page-section" aria-labelledby="memories-heading"><p className="family-eyebrow">{copy.memories}</p><h2 id="memories-heading">{copy.memoriesIntro}</h2><article className="family-memory"><figure><Image unoptimized src="/images/demo/memory.webp" alt={copy.memoryAlt} width={1672} height={941} sizes="(max-width: 720px) 100vw, 620px" /><figcaption>{copy.memoryCaption}</figcaption></figure><div className="family-memory-copy"><p className="family-state" role={state.approved ? "status" : undefined}>{state.approved && <Check size={17} aria-hidden="true" />}{state.approved ? copy.memoryApproved : copy.memoryStatus}</p><h3>{copy.memoryTitle}</h3><p>{copy.memoryBody}</p>{state.approved ? <><p className="family-small-copy">{copy.memoryApprovedHint}</p><Link ref={companionLink} className="family-button" href="/demo/companion">{copy.companion}<ArrowUpRight size={17} aria-hidden="true" /></Link></> : <button className="family-button" type="button" onClick={() => { approving.current = true; dispatch({ type: "approve" }); }}><Check size={18} aria-hidden="true" />{copy.memoryApprove}</button>}<p className="family-small-copy family-memory-disclosure">{copy.memoryReviewHint}</p></div></article></section>
  );
}

const people = [
  { name: copy.david, role: copy.davidRole, about: copy.davidAbout, detail: copy.davidDetail, image: "david", alt: copy.davidAlt, availability: "" },
  { name: copy.tendai, role: copy.tendaiRole, about: copy.tendaiAbout, detail: copy.tendaiDetail, image: "tendai", alt: copy.tendaiAlt, availability: copy.tendaiAvailability },
  { name: copy.sarah, role: copy.sarahRole, about: copy.sarahAbout, detail: copy.sarahDetail, image: "sarah", alt: copy.sarahAlt, availability: copy.sarahAvailability },
] as const;

function People(): ReactElement {
  return (
    <section className="family-page-section" aria-labelledby="people-heading"><p className="family-eyebrow">{copy.people}</p><h2 id="people-heading">{copy.peopleIntro}</h2><p className="family-page-disclosure">{copy.peopleDisclosure}</p><div className="family-people-list">{people.map((person) => <article className="family-person" key={person.image}><Image unoptimized src={`/images/demo/${person.image}.webp`} alt={person.alt} width={240} height={300} sizes="(max-width: 540px) 104px, 144px" /><div><h3>{person.name}</h3><p>{person.role}</p>{person.availability && <span className="family-person-availability">{person.availability}</span>}<details><summary>{person.about}<ChevronRight size={17} aria-hidden="true" /></summary><p>{person.detail}</p></details></div></article>)}</div></section>
  );
}

function CarePlan(): ReactElement {
  const { state, dispatch } = useDemo();
  const medicineStatus = useRef<HTMLParagraphElement>(null);
  const completing = useRef(false);
  useEffect(() => {
    if (state.medicineDone && completing.current) {
      medicineStatus.current?.focus();
      completing.current = false;
    }
  }, [state.medicineDone]);
  return (
    <section className="family-page-section" aria-labelledby="care-heading"><p className="family-eyebrow">{copy.care}</p><h2 id="care-heading">{copy.careIntro}</h2><p className="family-page-disclosure">{copy.careDisclosure}</p><article className="family-care-medicine"><Pill size={29} aria-hidden="true" /><div><p className="family-eyebrow">{copy.medicineSchedule}</p><h3>{copy.medicineTitle}</h3><p>{copy.medicineDescription}</p>{state.medicineDone ? <><p ref={medicineStatus} tabIndex={-1} className="family-state" role="status"><Check size={17} aria-hidden="true" />{copy.medicineDone}</p><p className="family-small-copy">{copy.medicineDoneDetail}</p></> : <button className="family-button" type="button" onClick={() => {completing.current=true;dispatch({type:"medicine"});}}>{copy.medicineButton}</button>}</div></article><div className="family-care-preferences"><h3>{copy.preferencesHeading}</h3><p>{copy.preferencesBody}</p><h3>{copy.handoverHeading}</h3><p>{copy.handoverBody}</p><Link className="family-text-link" href="/demo/diary">{copy.addDiaryNote}<ChevronRight size={17} aria-hidden="true" /></Link></div></section>
  );
}

export function FamilyDemo({ section = "today" }: { section?: string }): ReactElement {
  return (
    <div className="family-shell"><a className="family-skip" href="#family-main">{copy.skip}</a><TourBanner /><DemoNotice /><div className="family-layout"><FamilySidebar section={section} /><main id="family-main" className="family-main" tabIndex={-1} aria-labelledby="family-heading"><TourStep section={section} /><PersonHeader />{section === "diary" ? <Diary /> : section === "memories" ? <Memories /> : section === "people" ? <People /> : section === "care" ? <CarePlan /> : <Today />}</main></div></div>
  );
}


