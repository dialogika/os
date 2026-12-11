"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { sessionRequest } from "@/lib/auth/client-api";
import type { Session } from "@/lib/auth/rbac";
import type { Inbox, Teammate } from "@/types/workspace";

interface Remote<T> { data: T | null; error: string }
type Bridge = { status: "online" | "offline" | "unavailable" };

function useRemote<T>(load: ((signal: AbortSignal) => Promise<T>) | null, interval: number) {
  const [result, setResult] = useState<Remote<T>>({ data: null, error: "" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        if (document.visibilityState !== "hidden") {
          const data = await load!(controller.signal);
          if (!controller.signal.aborted) setResult({ data, error: "" });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ data: null, error: "Gagal memuat data." });
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, interval);
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [load, tick, interval]);
  return { ...result, refresh: () => setTick((value) => value + 1) };
}

type Feed<T> = Remote<T> & { refresh: () => void };
type Workspace = { session: Session; user: User; inbox: Feed<Inbox>; team: Feed<Teammate[]>; bridge: Feed<Bridge> };
const Context = createContext<Workspace | null>(null);

export function WorkspaceProvider({ session, user, children }: { session: Session; user: User; children: ReactNode }) {
  const loadInbox = useCallback((signal: AbortSignal) => sessionRequest<Inbox>(user, "/api/notifications", { signal }), [user]);
  const loadTeam = useCallback(async (signal: AbortSignal) => {
    await sessionRequest(user, "/api/workspace", { method: "POST", signal });
    return sessionRequest<Teammate[]>(user, "/api/workspace", { signal });
  }, [user]);
  const loadBridge = useCallback((signal: AbortSignal) => sessionRequest<Bridge>(user, "/api/mac/health", { signal }), [user]);
  const inbox = useRemote(loadInbox, 90_000);
  const team = useRemote(session.role === "mentor" ? null : loadTeam, 90_000);
  const bridge = useRemote(session.role === "mentor" ? null : loadBridge, 60_000);
  return <Context.Provider value={{ session, user, inbox, team, bridge }}>{children}</Context.Provider>;
}

export function useWorkspace() {
  const workspace = useContext(Context);
  if (!workspace) throw new Error("WorkspaceProvider missing");
  return workspace;
}
