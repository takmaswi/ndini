"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import { useAction } from "convex/react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Brand } from "@/components/logo";
import { en } from "@/i18n/en";
import { errorMessage, useSession } from "@/lib/account/session";

const a = en.account;
type Role = "self" | "family" | "carer" | "friend";
const roles: Array<{ value: Role; label: string }> = [
  { value: "family", label: a.roleFamily },
  { value: "carer", label: a.roleCarer },
  { value: "friend", label: a.roleFriend },
  { value: "self", label: a.roleSelf },
];

function Shell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }): ReactElement {
  return (
    <div className="auth-page">
      <header className="auth-top"><Link href="/" aria-label={en.app.name}><Brand size="sm" /></Link><Link className="auth-back" href="/"><ArrowLeft size={17} aria-hidden="true" />{a.backHome}</Link></header>
      <main className="auth-card" id="main">
        <h1>{title}</h1>
        <p className="auth-intro">{intro}</p>
        {children}
      </main>
      <p className="auth-preview">{a.previewNote}</p>
    </div>
  );
}

export function AuthForm({ mode }: { mode: "signin" | "signup" }): ReactElement {
  const { available } = useSession();
  if (!available) {
    return <Shell title={mode === "signin" ? a.signInTitle : a.signUpTitle} intro={a.unavailable}><Link className="demo-button" href="/demo">{en.demoLanding.explore}</Link></Shell>;
  }
  return <ConnectedForm mode={mode} />;
}

function ConnectedForm({ mode }: { mode: "signin" | "signup" }): ReactElement {
  const router = useRouter();
  const { token, ready, setToken } = useSession();
  const signIn = useAction(api.password.signIn);
  const signUp = useAction(api.password.signUp);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("family");
  const [personName, setPersonName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (ready && token) router.replace("/app"); }, [ready, token, router]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = mode === "signin"
        ? await signIn({ email, password })
        : await signUp({ name, email, password, role, personName: role === "self" ? name : personName });
      setToken(result.token);
      router.replace("/app");
    } catch (caught) {
      setError(errorMessage(caught, en.app.somethingWrong));
      setBusy(false);
    }
  }

  const signup = mode === "signup";
  return (
    <Shell title={signup ? a.signUpTitle : a.signInTitle} intro={signup ? a.signUpIntro : a.signInIntro}>
      <form className="auth-form" onSubmit={submit} noValidate={false}>
        {signup && <div className="auth-field"><label htmlFor="name">{a.yourName}</label><input id="name" name="name" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>}
        <div className="auth-field"><label htmlFor="email">{a.email}</label><input id="email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="auth-field">
          <label htmlFor="password">{a.password}</label>
          <div className="auth-password"><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : 1} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby={signup ? "password-hint" : undefined} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? a.hidePassword : a.showPassword}>{showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div>
          {signup && <p id="password-hint" className="auth-hint">{a.passwordHint}</p>}
        </div>
        {signup && <fieldset className="auth-roles"><legend>{a.whoFor}</legend><div>{roles.map((item) => <label key={item.value} className="auth-role"><input type="radio" name="role" value={item.value} checked={role === item.value} onChange={() => setRole(item.value)} /><span>{item.label}</span></label>)}</div></fieldset>}
        {signup && role !== "self" && <div className="auth-field"><label htmlFor="personName">{a.personName}</label><input id="personName" name="personName" required maxLength={80} value={personName} onChange={(e) => setPersonName(e.target.value)} aria-describedby="person-hint" /><p id="person-hint" className="auth-hint">{a.personHint}</p></div>}
        <div aria-live="assertive">{error && <p className="auth-error" role="alert">{error}</p>}</div>
        <button className="demo-button auth-submit" type="submit" disabled={busy}>{busy ? (signup ? a.signingUp : a.signingIn) : (signup ? a.signUp : a.signIn)}{!busy && <ArrowRight size={18} aria-hidden="true" />}</button>
      </form>
      {!signup && <p className="auth-small">{a.forgot}</p>}
      <div className="auth-switch">
        <p>{signup ? a.haveAccount : a.noAccount} <Link href={signup ? "/signin" : "/signup"}>{signup ? a.signInLink : a.createOne}</Link></p>
        <p><Link href="/demo">{a.tourInstead}</Link></p>
      </div>
    </Shell>
  );
}
