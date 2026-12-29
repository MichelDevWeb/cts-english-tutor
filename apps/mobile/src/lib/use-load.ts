import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/**
 * Loads data each time the screen is shown and on `reload`. Data that is already there stays on
 * screen when a reload fails. `load` must keep its identity between renders.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const run = useCallback(async () => {
    try {
      setData(await load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void run();
    }, [run]),
  );

  const reload = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  return { data, failed: failed && data === null, refreshing, reload };
}
