"use client";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/auth/AuthProvider";
import { useToast } from "@/components/Toast";

export interface PickedMember { id: string; fullName: string; phone: string; memberNumber?: string }

/** allowCreate: show "Add as new member" when nobody matches (used on the Record screen). */
export function MemberPicker({ value, onChange, allowCreate = false }: { value: PickedMember | null; onChange: (m: PickedMember | null) => void; allowCreate?: boolean }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<PickedMember[]>([]);
  const [searched, setSearched] = useState(false); // true once results for the current text have arrived
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "", memberNumber: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    setSearched(false);
    if (!q.trim() || value) { setOpts([]); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await apiFetch(`/api/members?${new URLSearchParams({ q, limit: "8" })}`);
      if (r.ok && n === seq.current) { setOpts((await r.json()).members); setSearched(true); setOpen(true); }
    }, 200);
    return () => clearTimeout(t);
  }, [q, value]);

  function startCreate() {
    const t = q.trim();
    const looksLikePhone = t.replace(/\D/g, "").length >= 7 && /^[\d\s+()-]+$/.test(t);
    setForm({ fullName: looksLikePhone ? "" : t, phone: looksLikePhone ? t : "", memberNumber: "" });
    setError(""); setCreating(true); setOpen(false);
  }
  async function create() {
    setBusy(true); setError("");
    const r = await apiFetch("/api/members", { method: "POST", body: JSON.stringify({ fullName: form.fullName, phone: form.phone, memberNumber: form.memberNumber }) });
    setBusy(false);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setError(j.issues?.[0]?.message ?? j.error ?? "Could not add member"); return; }
    const m = j.member;
    toast("success", `${m.fullName} added`);
    setCreating(false); setQ("");
    onChange({ id: m.id, fullName: m.fullName, phone: m.phone, memberNumber: m.memberNumber });
  }

  if (value) return (
    <div className="flex min-h-12 items-center justify-between rounded-lg border border-emerald-300 bg-emerald-50 px-3">
      <span className="min-w-0 truncate font-medium">{value.fullName} <span className="text-sm font-normal text-slate-600">{value.phone}</span></span>
      <button type="button" className="ml-2 min-h-12 px-2 text-sm text-slate-700 underline" onClick={() => { onChange(null); setQ(""); }}>Change</button>
    </div>
  );

  if (creating) return (
    <div className="space-y-3 rounded-lg border border-indigo-300 bg-indigo-50 p-3">
      <p className="font-semibold">Add new member</p>
      <div><label className="label" htmlFor="nm-name">Full name</label><input id="nm-name" className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} autoFocus={!form.fullName} /></div>
      <div><label className="label" htmlFor="nm-phone">Phone</label><input id="nm-phone" className="input" inputMode="tel" placeholder="024 123 4567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoFocus={!!form.fullName && !form.phone} /></div>
      <div><label className="label" htmlFor="nm-num">Member number (optional)</label><input id="nm-num" className="input" value={form.memberNumber} onChange={(e) => setForm({ ...form, memberNumber: e.target.value })} /></div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn flex-1" disabled={busy || !form.fullName.trim() || !form.phone.trim()} onClick={create}>{busy ? "Adding…" : "Add & select"}</button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => setCreating(false)}>Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="relative">
      <input className="input" placeholder="Search member by name, phone or number" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setOpen(true)} role="combobox" aria-controls="member-options" aria-expanded={open} aria-label="Member" autoComplete="off" />
      {open && q.trim() && (
        <ul id="member-options" className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-lg border bg-white shadow-lg" role="listbox">
          {searched && opts.length === 0 && <li className="p-3 text-sm text-slate-500">No matching member</li>}
          {opts.map((m) => (
            <li key={m.id}><button type="button" className="block min-h-12 w-full px-3 py-2 text-left hover:bg-slate-100" onClick={() => { onChange(m); setOpen(false); }}>
              <span className="font-medium">{m.fullName}</span> <span className="text-sm text-slate-600">{m.phone}{m.memberNumber ? ` · #${m.memberNumber}` : ""}</span>
            </button></li>
          ))}
          {allowCreate && searched && (
            <li><button type="button" className="block min-h-12 w-full border-t px-3 py-2 text-left font-medium text-indigo-700 hover:bg-indigo-50" onClick={startCreate}>
              ＋ {opts.length === 0 ? `Add “${q.trim()}” as a new member` : "Not in the list? Add a new member"}
            </button></li>
          )}
        </ul>
      )}
    </div>
  );
}
