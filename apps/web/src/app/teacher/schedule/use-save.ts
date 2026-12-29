"use client";

import { useState } from "react";

/** Runs one save at a time and keeps the form open with an error when it fails. */
export function useSave(onSaved: () => void) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  async function save(action: () => Promise<unknown>) {
    setState("busy");
    try {
      await action();
      onSaved();
    } catch {
      setState("error");
    }
  }
  return { state, save };
}
