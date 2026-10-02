import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Music, Users, Heart } from "lucide-react";
import { t } from "@/i18n";
import { en } from "@/i18n/en";
import { Brand } from "@/components/logo";

export function DemoLanding() {
  return <div className="ndini-demo demo-landing">
    <header className="landing-header">
      <Link className="demo-wordmark" href="/" aria-label={t("app.name")}><Brand size="md" /></Link>
      <nav aria-label={t("demoLanding.navigation")}><Link href="#how">{t("demoLanding.howNav")}</Link><Link href="#companion">{t("demoLanding.companionNav")}</Link><Link href="#family">{t("demoLanding.familyNav")}</Link></nav>
      <div className="landing-account">
        <Link className="demo-text-link landing-signin" href="/signin">{t("demoLanding.signIn")}</Link>
        <Link className="demo-button" href="/signup">{t("demoLanding.createAccount")}</Link>
      </div>
    </header>
    <main id="main">
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="demo-eyebrow">{t("demoLanding.eyebrow")}</p>
          <h1 id="hero-title">{t("demoLanding.title")}</h1>
          <p className="hero-description">{t("demoLanding.description")}</p>
          <div className="hero-actions"><Link href="/signup" className="demo-button">{t("demoLanding.startFree")}<ArrowRight size={19} aria-hidden /></Link><Link href="/demo" className="demo-button secondary">{t("demoLanding.explore")}</Link></div>
          <p className="demo-fine">{t("demoLanding.noAccount")}</p>
        </div>
        <figure className="hero-photo"><Image unoptimized src="/images/demo/family.webp" alt={t("demoLanding.heroAlt")} width={1672} height={941} sizes="(max-width: 760px) 100vw, 65vw" preload /><figcaption>{t("demoLanding.photoCaption")}</figcaption></figure>
      </section>
      <section id="how" className="landing-how" aria-labelledby="how-title">
        <p className="demo-eyebrow">{t("demoLanding.howEyebrow")}</p>
        <h2 id="how-title">{t("demoLanding.howTitle")}</h2>
        <ol>{en.demoLanding.howSteps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span><p>{step}</p></li>)}</ol>
        <div className="hero-actions landing-how-actions"><Link href="/signup" className="demo-button">{t("demoLanding.startFree")}<ArrowRight size={19} aria-hidden /></Link><Link href="/demo" className="demo-button secondary">{t("demoLanding.explore")}</Link></div>
      </section>
      <section className="landing-intro"><p className="demo-eyebrow">{t("demoLanding.introEyebrow")}</p><h2>{t("demoLanding.introTitle")}</h2><p>{t("demoLanding.introDescription")}</p></section>
      <section className="landing-journeys" aria-label={t("demoLanding.journeys")}>
        <article id="companion" className="journey companion-preview"><div className="journey-copy"><span className="demo-eyebrow">{t("demoLanding.companionEyebrow")}</span><h2>{t("demoLanding.companionTitle")}</h2><p>{t("demoLanding.companionDescription")}</p><Link href="/demo/companion" className="demo-text-link">{t("demoLanding.openCompanion")}<ArrowRight size={20} aria-hidden /></Link></div>
          <Link href="/demo/companion" className="companion-mini" aria-label={t("demoLanding.openCompanion")}><p>{t("demoLanding.greeting")}</p><div className="mini-tiles"><span><CalendarDays aria-hidden />{t("demoLanding.today")}</span><span><Image unoptimized src="/images/demo/tendai.webp" alt="" width={72} height={72} />{t("demoLanding.people")}</span><span><Music aria-hidden />{t("demoLanding.music")}</span><span><Image unoptimized src="/images/demo/david.webp" alt="" width={72} height={72} />{t("demoLanding.life")}</span></div><div className="mini-home"><Heart size={17} aria-hidden />{t("demoLanding.familiar")}</div></Link>
        </article>
        <article id="family" className="journey family-preview"><div className="journey-copy"><span className="demo-eyebrow">{t("demoLanding.familyEyebrow")}</span><h2>{t("demoLanding.familyTitle")}</h2><p>{t("demoLanding.familyDescription")}</p><Link href="/demo" className="demo-text-link">{t("demoLanding.openFamily")}<ArrowRight size={20} aria-hidden /></Link></div>
          <Link href="/demo" className="family-mini" aria-label={t("demoLanding.openFamily")}><div className="mini-person"><Image unoptimized src="/images/demo/david.webp" alt="" width={70} height={70} /><div><strong>{t("demoLanding.day")}</strong><p>{t("demoLanding.date")}</p></div><Users size={23} aria-hidden /></div><div className="mini-row"><time>08:30</time><span>{t("demoLanding.breakfast")}</span><small>{t("demoLanding.breakfastNote")}</small></div><div className="mini-row"><time>12:30</time><span>{t("demoLanding.lunch")}</span><small>{t("demoLanding.lunchNote")}</small></div><div className="mini-row next"><time>14:00</time><span>{t("demoLanding.visit")}</span><small>{t("demoLanding.visitNote")}</small></div><div className="mini-row"><time>18:00</time><span>{t("demoLanding.musicTime")}</span><small>{t("demoLanding.musicNote")}</small></div></Link>
        </article>
      </section>
      <section className="landing-invitation"><h2>{t("demoLanding.invitation")}</h2><p>{t("demoLanding.invitationDescription")}</p><div className="hero-actions landing-invitation-actions"><Link href="/signup" className="demo-button">{t("demoLanding.startFree")}<ArrowRight size={18} aria-hidden /></Link><Link href="/signin" className="demo-button secondary">{t("demoLanding.signIn")}</Link></div></section>
    </main>
    <footer className="landing-footer"><Link href="/" className="demo-wordmark" aria-label={t("app.name")}><Brand size="sm" /></Link><p>{t("demoLanding.disclosure")}</p><nav aria-label={t("demoLanding.navigation")}><Link href="/signin">{t("demoLanding.signIn")}</Link><Link href="/signup">{t("demoLanding.createAccount")}</Link><Link href="/demo">{t("demoLanding.explore")}</Link></nav></footer>
  </div>;
}
