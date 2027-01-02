import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

const LOAD_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("request_timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Loads data both on initial mount AND whenever the screen regains focus, with deduplication
 * and a 15-second timeout so screens never stay stuck on a loading skeleton.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const next = await withTimeout(load(), LOAD_TIMEOUT_MS);
      if (mounted.current) {
        setData(next);
        setFailed(false);
        setLoading(false);
      }
    } catch {
      if (mounted.current) {
        setFailed(true);
        setLoading(false);
      }
    } finally {
      inFlight.current = false;
    }
  }, [load]);

  // Run immediately on mount (critical after <Stack.Protected> role switch).
  useEffect(() => {
    void run();
  }, [run]);

  // Also refresh on focus transitions.
  useFocusEffect(
    useCallback(() => {
      void run();
    }, [run]),
  );

  const reload = useCallback(async () => {
    setRefreshing(true);
    inFlight.current = false;
    await run();
    if (mounted.current) setRefreshing(false);
  }, [run]);

  return { data, loading: loading && data === null, failed: failed && data === null, refreshing, reload };
}
