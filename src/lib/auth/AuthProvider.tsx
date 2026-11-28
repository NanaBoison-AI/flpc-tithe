"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

export type Role = "admin" | "recorder";
interface Ctx { user: User | null; role: Role | null; roleError: string | null; loading: boolean; logout: () => Promise<void>; refreshRole: () => Promise<void> }
const AuthCtx = createContext<Ctx>({ user: null, role: null, roleError: null, loading: true, logout: async () => {}, refreshRole: async () => {} });
export const useAuth = () => useContext(AuthCtx);

const IDLE_MS = Number(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_MINUTES ?? 30) * 60_000;
const EVENTS = ["mousedown", "keydown", "touchstart", "scroll", "visibilitychange"] as const;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const last = useRef(Date.now());

  // The role lives in Firestore (users/{uid}) and is read by the server, never trusted from the browser.
  const fetchRole = useCallback(async (u: User | null) => {
    setRoleError(null);
    if (!u) { setRole(null); return; }
    try {
      const r = await apiFetch("/api/me");
      const j = await r.json().catch(() => null);
      if (r.ok && (j?.role === "admin" || j?.role === "recorder")) { setRole(j.role); return; }
      setRole(null);
      if (r.status === 403) setRoleError(null); // genuinely no role assigned
      else if (r.status === 401) setRoleError("The server did not accept your sign-in (401). The server's Firebase credentials are probably for a different project than this login.");
      else setRoleError(`Server error (${r.status}${j?.detail ? `, code: ${j.detail}` : ""}). Check the server's Firebase environment variables and logs.`);
    } catch { setRole(null); setRoleError("Could not reach the server. Check your connection and try again."); }
  }, []);
  const refreshRole = useCallback(async () => { setLoading(true); await fetchRole(auth.currentUser); setLoading(false); }, [fetchRole]);

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u);
    await fetchRole(u);
    setLoading(false);
  }), [fetchRole]);

  const logout = useCallback(async () => { await signOut(auth); }, []);

  // Auto sign-out after inactivity. Uses wall-clock so it also fires after a sleeping phone wakes.
  useEffect(() => {
    if (!user) return;
    last.current = Date.now();
    const bump = () => { last.current = Date.now(); };
    EVENTS.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const timer = setInterval(() => { if (Date.now() - last.current >= IDLE_MS) signOut(auth); }, 15_000);
    return () => { EVENTS.forEach((e) => window.removeEventListener(e, bump)); clearInterval(timer); };
  }, [user]);

  return <AuthCtx.Provider value={{ user, role, roleError, loading, logout, refreshRole }}>{children}</AuthCtx.Provider>;
}

/** fetch wrapper that attaches the Firebase ID token. */
export async function apiFetch(path: string, init: RequestInit = {}) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(path, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}`, ...(init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}) }, cache: "no-store" });
  return res;
}
