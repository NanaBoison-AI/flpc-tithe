"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { AuthShell } from "@/components/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [fails, setFails] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (Date.now() < lockUntil) { setError("Too many attempts. Please wait a minute."); return; }
    setBusy(true); setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace("/dashboard");
    } catch {
      const n = fails + 1; setFails(n);
      if (n >= 5) { setLockUntil(Date.now() + 60_000); setFails(0); }
      setError("Incorrect email or password.");
    } finally { setBusy(false); }
  }

  return (
    <AuthShell title="FLPC Tithe Manager" subtitle="Staff sign in">
      <form onSubmit={submit} className="auth-form">
        <div><label className="auth-label" htmlFor="email">Email</label>
          <input id="email" className="auth-input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="auth-label" htmlFor="pw">Password</label>
          <div className="relative">
            <input id="pw" className="auth-input pr-12" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="auth-eye">
              {show ? (
                // eye-off: password is currently visible
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
              ) : (
                // eye: password is currently hidden
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
              )}
            </button>
          </div></div>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <button className="auth-btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <Link href="/forgot-password" className="auth-link">Forgot password?</Link>
      </form>
    </AuthShell>
  );
}
