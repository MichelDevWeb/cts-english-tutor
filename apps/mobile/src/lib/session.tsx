import type { Me } from "@cts/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";
import { authClient } from "./auth-client";

export type Workspace = "student" | "teacher" | "admin";

interface AppSessionValue {
  hasSession: boolean;
  sessionPending: boolean;
  me: Me | null;
  meLoading: boolean;
  meError: boolean;
  reloadMe: () => Promise<void>;
  workspace: Workspace;
  adminMode: "admin" | "teacher";
  setAdminMode: (mode: "admin" | "teacher") => void;
  isAdminInTeacherMode: boolean;
  signOut: () => Promise<void>;
}

const AppSessionContext = createContext<AppSessionValue | null>(null);

export function AppSessionProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id ?? null;

  const [me, setMe] = useState<Me | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [meError, setMeError] = useState(false);
  const [adminMode, setAdminMode] = useState<"admin" | "teacher">("admin");

  const reloadMe = useCallback(async () => {
    if (!userId) {
      setMe(null);
      setMeError(false);
      setMeLoading(false);
      return;
    }
    setMeLoading(true);
    setMeError(false);
    try {
      const fresh = await api.me();
      setMe(fresh);
    } catch {
      setMeError(true);
    } finally {
      setMeLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setMe(null);
      setMeError(false);
      setAdminMode("admin");
      return;
    }
    void reloadMe();
  }, [userId, reloadMe]);

  const role = me?.role ?? (session?.user as { role?: string } | undefined)?.role;
  const workspace: Workspace =
    role === "admin" ? adminMode : role === "teacher" ? "teacher" : "student";

  const signOut = useCallback(async () => {
    setMe(null);
    setAdminMode("admin");
    await authClient.signOut();
  }, []);

  const value = useMemo<AppSessionValue>(
    () => ({
      hasSession: !!session,
      sessionPending,
      me,
      meLoading,
      meError,
      reloadMe,
      workspace,
      adminMode,
      setAdminMode,
      isAdminInTeacherMode: role === "admin" && adminMode === "teacher",
      signOut,
    }),
    [session, sessionPending, me, meLoading, meError, reloadMe, workspace, adminMode, role, signOut],
  );

  return <AppSessionContext.Provider value={value}>{children}</AppSessionContext.Provider>;
}

export function useAppSession(): AppSessionValue {
  const ctx = useContext(AppSessionContext);
  if (!ctx) throw new Error("useAppSession must be used inside AppSessionProvider");
  return ctx;
}
