"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onIdTokenChanged, type User } from "firebase/auth";
import { clientAuth } from "@/lib/firebase/client";
import { sessionRequest } from "@/lib/auth/client-api";
import type { Session } from "@/lib/auth/rbac";

type AuthState =
  | { status: "loading" | "guest" }
  | { status: "error"; message: string }
  | { status: "ready"; user: User; session: Session };

const AuthContext = createContext<{ state: AuthState; retry: () => void } | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let generation = 0;
    let stop: (() => void) | undefined;
    const fail = (error: unknown) => setState({
      status: "error", message: error instanceof Error ? error.message : "Sesi tidak dapat diperiksa."
    });
    try {
      stop = onIdTokenChanged(clientAuth(), async (user) => {
        const current = ++generation;
        if (!user) { setState({ status: "guest" }); return; }
        setState((old) => old.status === "ready" && old.user.uid === user.uid ? old : { status: "loading" });
        try {
          const session = await sessionRequest<Session>(user, "/api/session");
          if (current === generation) setState({ status: "ready", user, session });
        } catch (error) { if (current === generation) fail(error); }
      });
    } catch (error) { fail(error); }
    return () => { ++generation; stop?.(); };
  }, [attempt]);
  return <AuthContext.Provider value={{ state, retry: () => { setState({ status: "loading" }); setAttempt((n) => n + 1); } }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}
