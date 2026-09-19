"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Small data loader for client pages: runs the loader, exposes reload. */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const value = await loaderRef.current();
      setData(value);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Loading data is the external system here. The caller controls when to reload through deps.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload: run, setData };
}

type Result = { data: unknown; error: unknown };

/** Throws Supabase errors (and missing rows) so useLoad can report them. */
export function must<R extends Result>(result: R): NonNullable<R["data"]> {
  if (result.error) throw result.error;
  if (result.data === null || result.data === undefined) throw new Error("not_found");
  return result.data as NonNullable<R["data"]>;
}

/** Like must, but a missing row is fine. */
export function maybe<R extends Result>(result: R): R["data"] {
  if (result.error) throw result.error;
  return result.data ?? null;
}
