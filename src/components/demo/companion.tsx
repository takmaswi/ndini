"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, CircleHelp, House, Music2, Volume2, Square, ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState, type JSX } from "react";
import { demoCompanion as copy } from "@/i18n/demo-companion";
import { useDemo } from "./provider";
import "./companion.css";
import { Brand } from "@/components/logo";
import { TourBanner, TourStep } from "./tour";

type Screen = "home" | "today" | "people" | "music" | "life" | "help" | "calm";
type Person = "tendai" | "sarah";

function HomeChoices({ navigate }: { navigate: (screen: Screen) => void }): JSX.Element {
  return <div className="companion-choices">
    <button className="companion-choice companion-choice-today" onClick={() => navigate("today")} aria-label={copy.today}>
      <CalendarDays aria-hidden="true" size={44} /><span><strong>{copy.today}</strong><small>{copy.todayHint}</small></span><ArrowRight aria-hidden="true" />
    </button>
    <button className="companion-choice" onClick={() => navigate("people")} aria-label={copy.people}>
      <Image unoptimized src="/images/demo/tendai.webp" alt="" width={640} height={640} sizes="100px" /><span><strong>{copy.people}</strong><small>{copy.peopleHint}</small></span><ArrowRight aria-hidden="true" />
    </button>
    <button className="companion-choice" onClick={() => navigate("music")} aria-label={copy.music}>
      <Music2 aria-hidden="true" size={44} /><span><strong>{copy.music}</strong><small>{copy.musicHint}</small></span><ArrowRight aria-hidden="true" />
    </button>
    <button className="companion-choice" onClick={() => navigate("life")} aria-label={copy.life}>
      <Image unoptimized src="/images/demo/family.webp" alt="" width={1672} height={941} sizes="100px" /><span><strong>{copy.life}</strong><small>{copy.lifeHint}</small></span><ArrowRight aria-hidden="true" />
    </button>
  </div>;
}

function Today(): JSX.Element {
  const { state } = useDemo();
  const events = [
    { time: copy.breakfastTime, title: copy.breakfast, description: copy.breakfastDetail, complete: false },
    { time: copy.lunchTime, title: copy.lunch, description: copy.lunchDetail, complete: false },
    { time: copy.visitTime, title: copy.visit, description: state.visitDone ? copy.visitDone : copy.visitPlanned, complete: state.visitDone },
  ];
  return <ol className="companion-day">{events.map((event) => <li key={event.title}>
    <div className="companion-event-time"><CalendarDays aria-hidden="true" />{event.time}</div>
    <div><h2>{event.title}</h2><p>{event.description}</p>{event.complete && <span className="companion-complete"><Check aria-hidden="true" />{copy.completed}</span>}</div>
  </li>)}</ol>;
}

function People(): JSX.Element {
  const [person, setPerson] = useState<Person | null>(null);
  const people = [{ key: "tendai" as const, name: copy.tendai, role: copy.tendaiRole, alt: copy.tendaiAlt }, { key: "sarah" as const, name: copy.sarah, role: copy.sarahRole, alt: copy.sarahAlt }];
  return <>
    <div className="companion-people">{people.map((item) => <button key={item.key} className="companion-person" onClick={() => setPerson(item.key)} aria-pressed={person === item.key}>
      <Image unoptimized src={`/images/demo/${item.key}.webp`} alt={item.alt} width={640} height={640} sizes="(max-width: 600px) 85vw, 340px" />
      <span><strong>{item.name}</strong><small>{item.role}</small></span>
    </button>)}</div>
    <div className="companion-person-detail" aria-live="polite">{person && <p>{person === "tendai" ? copy.tendaiDetail : copy.sarahDetail}</p>}</div>
    <p className="companion-note">{copy.peopleNotice}</p>
  </>;
}

function Life(): JSX.Element {
  const { state } = useDemo();
  return <div className="companion-memories">
    <figure><Image unoptimized src="/images/demo/family.webp" alt={copy.familyAlt} width={1672} height={941} sizes="(max-width: 700px) 100vw, 700px" /><figcaption><h2>{copy.familyTitle}</h2><p>{copy.familyCaption}</p></figcaption></figure>
    {state.approved && <figure><Image unoptimized src="/images/demo/memory.webp" alt={copy.memoryAlt} width={1672} height={941} sizes="(max-width: 700px) 100vw, 700px" /><figcaption><h2>{copy.memoryTitle}</h2><p>{copy.memoryCaption}</p></figcaption></figure>}
  </div>;
}

function Help({ navigate }: { navigate: (screen: Screen) => void }): JSX.Element {
  const [requested, setRequested] = useState(false);
  return <div className="companion-help">
    <p className="companion-disclosure">{copy.helpDisclosure}</p><p>{copy.helpAdvice}</p>
    <button className="companion-primary" onClick={() => setRequested(true)}>{copy.helpRequest}<ArrowRight aria-hidden="true" /></button>
    {requested && <p className="companion-help-result" role="status"><Check aria-hidden="true" />{copy.helpSuccess}</p>}
    <button className="companion-secondary" onClick={() => navigate("calm")}>{copy.calm}</button>
  </div>;
}

function Calm(): JSX.Element {
  return <ol className="companion-breathing">{[copy.breatheIn, copy.breatheOut, copy.breatheRest].map((instruction, index) => <li key={instruction}><span aria-hidden="true">{index + 1}</span>{instruction}</li>)}</ol>;
}

export function CompanionDemo(): JSX.Element {
  const {storageAvailable} = useDemo();
  const [screen, setScreen] = useState<Screen>("home");
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [audioError, setAudioError] = useState(false);
  const content = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const navigated = useRef(false);
  const titles: Record<Screen, string> = { home: copy.greeting, today: copy.today, people: copy.people, music: copy.music, life: copy.life, help: copy.helpTitle, calm: copy.calmTitle };
  const intros: Record<Screen, string> = { home: copy.welcome, today: copy.dayIntro, people: copy.peopleIntro, music: copy.musicIntro, life: copy.lifeIntro, help: "", calm: copy.calmIntro };

  useEffect(() => () => {
    const wasReading = speech.current !== null;
    speech.current = null;
    if (wasReading && window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);
  useEffect(() => {
    if (navigated.current) heading.current?.focus();
    const player = audio.current;
    return () => player?.pause();
  }, [screen]);

  function stopReading(): void {
    const wasReading = speech.current !== null;
    speech.current = null;
    if (wasReading && window.speechSynthesis) window.speechSynthesis.cancel();
    setReading(false);
  }
  function navigate(next: Screen): void {
    stopReading();
    audio.current?.pause();
    setMessage("");
    setAudioError(false);
    navigated.current = true;
    setScreen(next);
  }
  function readAloud(): void {
    if (reading) { stopReading(); setMessage(copy.readStopped); return; }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { setMessage(copy.readUnavailable); return; }
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((item) => item.lang.startsWith("en"));
    if (!voice) { setMessage(copy.voiceUnavailable); return; }
    audio.current?.pause();
    const utterance = new SpeechSynthesisUtterance(content.current?.innerText ?? titles[screen]);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.85;
    utterance.onend = () => { if (speech.current !== utterance) return; speech.current = null; setReading(false); setMessage(""); };
    utterance.onerror = () => { if (speech.current !== utterance) return; speech.current = null; setReading(false); setMessage(copy.readFailed); };
    speech.current = utterance;
    setReading(true);
    setMessage(copy.reading);
    try { window.speechSynthesis.speak(utterance); } catch { speech.current = null; setReading(false); setMessage(copy.readFailed); }
  }

  return <><TourBanner /><div className="companion-demo">
    <TourStep section="companion" />
    <header className="companion-header"><Link href="/" className="companion-brand" aria-label={copy.brand}><Brand size="md" /></Link><p>{copy.date}</p><span className="companion-demo-label">{copy.demo}</span></header>
    <main className="companion-main" ref={content}>
      {!storageAvailable && <p role="alert" className="companion-disclosure">{copy.storageUnavailable}</p>}
      <div className="companion-heading">{screen === "home" && <Image unoptimized src="/images/demo/david.webp" alt={copy.davidAlt} width={640} height={640} sizes="112px" priority />}<div><h1 ref={heading} tabIndex={-1}>{titles[screen]}</h1>{intros[screen] && <p>{intros[screen]}</p>}</div></div>
      {screen === "home" && <HomeChoices navigate={navigate} />}
      {screen === "today" && <Today />}
      {screen === "people" && <People />}
      {screen === "music" && <section className="companion-music"><Music2 aria-hidden="true" size={56} /><h2>{copy.musicTitle}</h2><p>{copy.musicDescription}</p><audio ref={audio} controls preload="metadata" aria-label={copy.audioLabel} onError={() => setAudioError(true)} onPlay={stopReading}><source src="/samples/demo-music.wav" type="audio/wav" />{copy.audioFallback}</audio>{audioError && <p role="alert">{copy.musicUnavailable}</p>}</section>}
      {screen === "life" && <Life />}
      {screen === "help" && <Help navigate={navigate} />}
      {screen === "calm" && <Calm />}
    </main>
    {message && <p className="companion-speech-status" role="status">{message}</p>}
    <footer className="companion-footer"><nav aria-label={copy.navigation}>
      <button onClick={() => navigate("home")} aria-current={screen === "home" ? "page" : undefined}><House aria-hidden="true" /><span>{copy.home}</span></button>
      <button className="companion-help-button" onClick={() => navigate("help")} aria-current={screen === "help" ? "page" : undefined}><CircleHelp aria-hidden="true" /><span>{copy.help}</span></button>
      <button onClick={readAloud}>{reading ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}<span>{reading ? copy.stopReading : copy.read}</span></button>
    </nav></footer>
    <Link href="/demo" className="companion-family-link" onClick={stopReading}>{copy.family}</Link>
  </div></>;
}


