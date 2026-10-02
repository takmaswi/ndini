"use client";

import { createContext, useContext, useState, useSyncExternalStore, type Dispatch, type ReactNode } from "react";
import { demoReducer, initialDemoState, restoreDemoState, type DemoAction, type DemoState } from "@/lib/demo/model";

type Value = { state: DemoState; dispatch: Dispatch<DemoAction>; reset: () => void; storageAvailable: boolean };
const Context = createContext<Value | null>(null);
const key = "ndini.linen.demo.v1";

function createStore() {
  const server = {state:initialDemoState(),storageAvailable:true};
  let snapshot = server;
  let initialized = false;
  const listeners = new Set<() => void>();
  function initialize() {
    if (initialized) return;
    initialized = true;
    try { snapshot = {...snapshot,state:restoreDemoState(sessionStorage.getItem(key))}; }
    catch { snapshot = {...snapshot,storageAvailable:false}; }
  }
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => server,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      initialize();
      return () => {listeners.delete(listener);};
    },
    dispatch: (action:DemoAction) => {
      initialize();
      snapshot = {...snapshot,state:demoReducer(snapshot.state,action)};
      try { sessionStorage.setItem(key,JSON.stringify(snapshot.state)); }
      catch {snapshot={...snapshot,storageAvailable:false};}
      listeners.forEach(listener=>listener());
    },
  };
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStore);
  const snapshot = useSyncExternalStore(store.subscribe,store.getSnapshot,store.getServerSnapshot);
  return <Context.Provider value={{...snapshot, dispatch:store.dispatch, reset: () => store.dispatch({type:"reset"})}}>{children}</Context.Provider>;
}

export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("DemoProvider is required");
  return value;
}
