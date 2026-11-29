"use client";
import { useState } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { AuthShell } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await sendPasswordResetEmail(auth, email.trim()); } catch { /* never reveal whether the account exists */ }
    setDone(true); setBusy(false);
  }
  return (
    <AuthShell title="Reset password" subtitle="We will email you a link to choose a new password.">
      <form onSubmit={submit} className="auth-form">
        {done ? <p className="auth-ok" role="status">If that email has an account, a reset link has been sent.</p> : (<>
          <div><label className="auth-label" htmlFor="email">Email</label>
            <input id="email" className="auth-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button className="auth-btn" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></>)}
        <Link href="/login" className="auth-link">Back to sign in</Link>
      </form>
    </AuthShell>
  );
}
