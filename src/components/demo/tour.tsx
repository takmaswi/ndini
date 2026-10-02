"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import type { ReactElement } from "react";
import { Brand } from "@/components/logo";
import { en } from "@/i18n/en";
import { interpolate } from "@/i18n";
import "./tour.css";

const tour = en.tour;
export const TOUR_PAGES = ["/demo", "/demo/diary", "/demo/memories", "/demo/people", "/demo/care", "/demo/companion"] as const;
const SECTION_INDEX: Record<string, number> = { today: 0, diary: 1, memories: 2, people: 3, care: 4, companion: 5 };

/** Top bar shown on every tour page: a way home, and a way to sign in or sign up. */
export function TourBanner({ children }: { children?: ReactElement }): ReactElement {
  return (
    <div className="tour-banner">
      <div className="tour-banner-line">
        <Link href="/" className="tour-banner-brand" aria-label={tour.home}><Brand size="sm" inverse /></Link>
        <p><Compass size={16} aria-hidden="true" /><strong>{tour.label}</strong><span>{tour.banner}</span></p>
        <nav className="tour-banner-actions" aria-label={tour.label}>
          <Link href="/signin" className="tour-link">{tour.signIn}</Link>
          <Link href="/signup" className="tour-cta"><span className="tour-long">{tour.finish}</span><span className="tour-short">{tour.finishShort}</span></Link>
        </nav>
      </div>
      {children}
    </div>
  );
}

/** The current step of the guided tour, with Back and Next. */
export function TourStep({ section }: { section: string }): ReactElement {
  const index = SECTION_INDEX[section] ?? 0;
  const step = tour.steps[index];
  const total = tour.steps.length;
  const last = index === total - 1;
  return (
    <section className={`tour-step${section === "companion" ? " tour-step-companion" : ""}`} aria-labelledby="tour-step-title">
      <div className="tour-step-copy">
        <p className="tour-step-count">{interpolate(tour.stepOf, { n: index + 1, total })}</p>
        <h2 id="tour-step-title">{step.title}</h2>
        <p>{step.body}</p>
        {last && <p className="tour-step-done"><strong>{tour.doneTitle}</strong> {tour.doneBody}</p>}
      </div>
      <div className="tour-step-actions">
        {index > 0 ? <Link className="tour-secondary" href={TOUR_PAGES[index - 1]}><ArrowLeft size={17} aria-hidden="true" />{tour.back}</Link> : <Link className="tour-secondary" href="/"><ArrowLeft size={17} aria-hidden="true" />{tour.home}</Link>}
        {last ? <Link className="tour-primary" href="/signup">{tour.finish}<ArrowRight size={17} aria-hidden="true" /></Link>
          : <Link className="tour-primary" href={TOUR_PAGES[index + 1]}>{tour.next}: {tour.steps[index + 1].title}<ArrowRight size={17} aria-hidden="true" /></Link>}
      </div>
      <ol className="tour-dots" aria-hidden="true">{tour.steps.map((item, dot) => <li key={item.title} className={dot === index ? "is-current" : dot < index ? "is-past" : undefined} />)}</ol>
    </section>
  );
}
