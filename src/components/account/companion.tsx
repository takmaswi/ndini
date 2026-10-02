"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useMutation } from "convex/react";
import { ArrowRight, CalendarDays, Check, CircleHelp, House, Images, Music2, Square, UsersRound, Volume2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Brand } from "@/components/logo";
import { en } from "@/i18n/en";
import { interpolate } from "@/i18n";
import { useSession } from "@/lib/account/session";
import { Loading, initials, useCircle, type CircleData } from "./workspace";
import "@/components/demo/companion.css";

const a = en.account;
const c = en.demoCompanion;
type Screen = "home" | "today" | "people" | "music" | "life" | "help" | "calm";

function greeting(name: string): string {
  const hour = new Date().getHours();
  const key = hour < 12 ? a.companionGreetingMorning : hour < 17 ? a.companionGreetingAfternoon : a.companionGreetingEvening;
  return interpolate(key, { name });
}

function Choices({ go }: { go: (screen: Screen) => void }): ReactElement {
  const choices = [
    { screen: "today" as const, Icon: CalendarDays, title: c.today, hint: c.todayHint },
    { screen: "people" as const, Icon: UsersRound, title: c.people, hint: c.peopleHint },
    { screen: "music" as const, Icon: Music2, title: c.music, hint: c.musicHint },
    { screen: "life" as const, Icon: Images, title: c.life, hint: c.lifeHint },
  ];
  return <div className="companion-choices">{choices.map(({ screen, Icon, title, hint }, index) => <button key={screen} className={index === 0 ? "companion-choice companion-choice-today" : "companion-choice"} onClick={() => go(screen)}>
    <Icon aria-hidden="true" size={44} /><span><strong>{title}</strong><small>{hint}</small></span><ArrowRight aria-hidden="true" />
  </button>)}</div>;
}

function Today({ data }: { data: CircleData }): ReactElement {
  const events = data.items.filter((item) => item.kind === "event").sort((x, y) => (x.time || "99").localeCompare(y.time || "99"));
  if (events.length === 0) return <p>{a.companionTodayEmpty}</p>;
  return <ol className="companion-day">{events.map((item) => <li key={item.id}>
    <div className="companion-event-time"><CalendarDays aria-hidden="true" />{item.time}</div>
    <div><h2>{item.title}</h2>{item.body && <p>{item.body}</p>}{item.done && <span className="companion-complete"><Check aria-hidden="true" />{c.completed}</span>}</div>
  </li>)}</ol>;
}

function People({ data }: { data: CircleData }): ReactElement {
  const people = data.items.filter((item) => item.kind === "person");
  if (people.length === 0) return <p>{a.companionPeopleEmpty}</p>;
  return <ul className="account-companion-people">{people.map((item) => <li key={item.id}><span className="account-avatar account-avatar-companion" aria-hidden="true">{initials(item.title)}</span><span><strong>{item.title}</strong>{item.body && <small>{item.body}</small>}</span></li>)}</ul>;
}

function Life({ data }: { data: CircleData }): ReactElement {
  const memories = data.items.filter((item) => item.kind === "memory" && item.done);
  if (memories.length === 0) return <p>{a.companionLifeEmpty}</p>;
  return <div className="account-companion-memories">{memories.map((item) => <article key={item.id}><h2>{item.title}</h2>{item.body && <p>{item.body}</p>}</article>)}</div>;
}

export function AccountCompanion(): ReactElement {
  const { data } = useCircle();
  const { token } = useSession();
  const markSeen = useMutation(api.circle.markCompanionSeen);
  const [screen, setScreen] = useState<Screen>("home");
  const [reading, setReading] = useState(false);
  const [helpSent, setHelpSent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const seen = data?.circle.companionSeen;

  useEffect(() => { if (token && seen === false) void markSeen({ token }); }, [token, seen, markSeen]);
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [screen]);
  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* unsupported */ } }, []);

  if (!data) return <Loading />;
  const name = data.circle.personName;
  const titles: Record<Screen, string> = { home: greeting(name), today: c.today, people: c.people, music: c.music, life: c.life, help: c.helpTitle, calm: c.calmTitle };
  const intros: Record<Screen, string> = { home: c.welcome, today: "", people: "", music: c.musicIntro, life: c.lifeIntro, help: "", calm: c.calmIntro };

  function stop(): void { try { window.speechSynthesis?.cancel(); } catch { /* unsupported */ } setReading(false); }
  function go(next: Screen): void { stop(); moved.current = true; setHelpSent(false); setScreen(next); }
  function read(): void {
    if (reading) { stop(); return; }
    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(content.current?.innerText ?? titles[screen]);
    utterance.rate = 0.85;
    utterance.onend = () => setReading(false);
    utterance.onerror = () => setReading(false);
    setReading(true);
    window.speechSynthesis.speak(utterance);
  }

  return <div className="companion-demo">
    <header className="companion-header"><Link href="/app" className="companion-brand" aria-label={en.app.name}><Brand size="md" /></Link><p>{new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" })}</p><Link href="/app" className="account-companion-exit" onClick={stop}>{a.companionBack}</Link></header>
    <main className="companion-main" ref={content}>
      <div className="companion-heading">{screen === "home" && <span className="account-avatar account-avatar-hero" aria-hidden="true">{initials(name)}</span>}<div><h1 ref={heading} tabIndex={-1}>{titles[screen]}</h1>{intros[screen] && <p>{intros[screen]}</p>}</div></div>
      {screen === "home" && <Choices go={go} />}
      {screen === "today" && <Today data={data} />}
      {screen === "people" && <People data={data} />}
      {screen === "music" && <section className="companion-music"><Music2 aria-hidden="true" size={56} /><h2>{a.companionMusicTitle}</h2><p>{a.companionMusicBody}</p><audio controls preload="metadata" aria-label={c.audioLabel} onPlay={stop}><source src="/samples/demo-music.wav" type="audio/wav" />{c.audioFallback}</audio></section>}
      {screen === "life" && <Life data={data} />}
      {screen === "help" && <div className="companion-help"><p className="companion-disclosure">{a.helpBody}</p><p>{c.helpAdvice}</p>
        <button className="companion-primary" onClick={() => setHelpSent(true)}>{a.helpRequest}<ArrowRight aria-hidden="true" /></button>
        {helpSent && <p className="companion-help-result" role="status"><Check aria-hidden="true" />{a.helpSent}</p>}
        <button className="companion-secondary" onClick={() => go("calm")}>{c.calm}</button></div>}
      {screen === "calm" && <ol className="companion-breathing">{[c.breatheIn, c.breatheOut, c.breatheRest].map((line, index) => <li key={line}><span aria-hidden="true">{index + 1}</span>{line}</li>)}</ol>}
    </main>
    <footer className="companion-footer"><nav aria-label={c.navigation}>
      <button onClick={() => go("home")} aria-current={screen === "home" ? "page" : undefined}><House aria-hidden="true" /><span>{c.home}</span></button>
      <button className="companion-help-button" onClick={() => go("help")} aria-current={screen === "help" ? "page" : undefined}><CircleHelp aria-hidden="true" /><span>{c.help}</span></button>
      <button onClick={read}>{reading ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}<span>{reading ? c.stopReading : c.read}</span></button>
    </nav></footer>
    <Link href="/app" className="companion-family-link" onClick={stop}>{a.companionBack}</Link>
  </div>;
}
