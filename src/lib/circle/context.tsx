"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { CircleContextValue } from "@/lib/circle/load";
import { permissionsFor, type Permissions } from "@/lib/permissions";

type Ctx = CircleContextValue & { can: Permissions; personName: string };

const CircleContext = createContext<Ctx | null>(null);

export function CircleProvider({ value, children }: { value: CircleContextValue; children: ReactNode }) {
  const ctx = useMemo<Ctx>(
    () => ({
      ...value,
      can: permissionsFor(value.member),
      personName: value.person?.preferred_name || value.person?.full_name || "",
    }),
    [value],
  );
  return <CircleContext.Provider value={ctx}>{children}</CircleContext.Provider>;
}

export function useCircle(): Ctx {
  const ctx = useContext(CircleContext);
  if (!ctx) throw new Error("useCircle must be used inside CircleProvider");
  return ctx;
}
