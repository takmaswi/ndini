"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

const KEY = "ndini.session.v1";
const listeners = new Set<() => void>();

function read(): string {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}

function write(token: string): void {
  try { if (token) localStorage.setItem(KEY, token); else localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  listeners.forEach((listener) => listener());
}

/** Clears the session without re-rendering, used right before leaving the page on sign out. */
let leaving = false;
export function isLeaving(): boolean { return leaving; }
export function forgetSession(): void {
  leaving = true;
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}

let client: ConvexReactClient | null = null;
function getClient(): ConvexReactClient | null {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  client ??= new ConvexReactClient(url);
  return client;
}

// "pending" until the browser has read storage, so pages never flash a signed out state.
type Session = { token: string; ready: boolean; available: boolean; setToken: (token: string) => void };
const Context = createContext<Session | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const token = useSyncExternalStore(subscribe, read, () => "\u0000");
  const convex = useMemo(() => getClient(), []);
  const setToken = useCallback((value: string) => write(value), []);
  const value = useMemo<Session>(() => ({ token: token === "\u0000" ? "" : token, ready: token !== "\u0000", available: convex !== null, setToken }), [token, convex, setToken]);
  if (!convex) return <Context.Provider value={value}>{children}</Context.Provider>;
  return <ConvexProvider client={convex}><Context.Provider value={value}>{children}</Context.Provider></ConvexProvider>;
}

export function useSession(): Session {
  const value = useContext(Context);
  if (!value) throw new Error("AccountProvider is required");
  return value;
}

export function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error && typeof (error as { data: unknown }).data === "string") return (error as { data: string }).data;
  return fallback;
}
