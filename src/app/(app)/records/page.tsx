"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, useAuth } from "@/lib/auth/AuthProvider";
import { useToast } from "@/components/Toast";
import { MemberPicker, type PickedMember } from "@/components/MemberPicker";
import { ExportDialog } from "@/components/ExportDialog";
import { sendSmsFor } from "@/lib/sendSms";
import { CAN_VOID, CAN_EDIT_RECORD, CAN_EXPORT } from "@/lib/auth/roles";
import { MonthMultiSelect } from "@/components/MonthMultiSelect";
import { labelTitheMonths, parseTitheMonths } from "@/lib/tithes/months";
import { formatMoney } from "@/lib/money";
import { presetRange, todayInTz, formatDmy } from "@/lib/time";
import { METHOD_LABEL, PAYMENT_METHODS } from "@/lib/tithes/schema";

interface Row { id: string; paymentDate: string; titheMonths: string; memberName: string; amount: number; currency: string; method: string; reference?: string; note?: string; status: "active" | "voided"; smsStatus: string; recordedBy: string; voidReason?: string }
interface Result { rows: Row[]; count: number; sum: number; voided: number; truncated: boolean; total: number }
type Preset = "this_month" | "last_month" | "this_year" | "custom";

export default function RecordsPage() {
  const { role } = useAuth();
  const toast = useToast();
  const [tz, setTz] = useState("Africa/Accra");
  const [preset, setPreset] = useState<Preset>("this_month");
  const [range, setRange] = useState(() => presetRange("this_month"));
  const [member, setMember] = useState<PickedMember | null>(null);
  const [method, setMethod] = useState(""); const [status, setStatus] = useState("active"); const [sms, setSms] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportBtn = useRef<HTMLButtonElement>(null);
  const [edit, setEdit] = useState<Row | null>(null);
  const [ef, setEf] = useState<{ amount: string; paymentDate: string; titheMonths: string[]; paymentMethod: string; reference: string; note: string }>({ amount: "", paymentDate: "", titheMonths: [], paymentMethod: "cash", reference: "", note: "" });

  useEffect(() => { (async () => { const r = await apiFetch("/api/settings"); if (r.ok) { const s = await r.json(); setTz(s.timezone); } })(); }, []);
  useEffect(() => { if (preset !== "custom") setRange(presetRange(preset, tz)); }, [preset, tz]);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ from: range.from, to: range.to, status });
    if (member) p.set("memberId", member.id); if (method) p.set("method", method); if (sms) p.set("smsStatus", sms);
    const r = await apiFetch(`/api/records?${p}`);
    setLoading(false);
    if (r.ok) setRes(await r.json()); else { const j = await r.json().catch(() => ({})); toast("error", j.issues?.[0]?.message ?? j.error ?? "Could not load records"); }
  }, [range, member, method, status, sms, toast]);
  useEffect(() => { load(); }, [load]);

  async function voidRow(r: Row) {
    const reason = window.prompt(`Void ${r.memberName}'s ${formatMoney(r.amount, r.currency)} on ${formatDmy(r.paymentDate)}?\nEnter a reason (required):`);
    if (!reason?.trim()) return;
    const x = await apiFetch(`/api/tithes/${r.id}/void`, { method: "POST", body: JSON.stringify({ reason }) });
    if (x.ok) { toast("success", "Record voided"); load(); } else { const j = await x.json().catch(() => ({})); toast("error", j.issues?.[0]?.message ?? j.error ?? "Could not void"); }
  }
  async function sendSms(r: Row) {
    const x = await sendSmsFor(r.id);
    toast(x.ok ? "success" : "error", x.text);
    load();
  }
  function openEdit(r: Row) { setEdit(r); setEf({ amount: (r.amount / 100).toFixed(2), paymentDate: r.paymentDate, titheMonths: parseTitheMonths(r.titheMonths), paymentMethod: r.method, reference: r.reference ?? "", note: r.note ?? "" }); }
  async function saveEdit(e: React.FormEvent) {
    e.preventDefault(); if (!edit) return;
    if (ef.titheMonths.length === 0) { toast("error", "Choose at least one tithe month"); return; }
    const x = await apiFetch(`/api/tithes/${edit.id}`, { method: "PATCH", body: JSON.stringify(ef) });
    if (x.ok) { toast("success", "Record updated"); setEdit(null); load(); } else { const j = await x.json().catch(() => ({})); toast("error", j.issues?.[0]?.message ?? j.error ?? "Could not update"); }
  }

  const isAdmin = role === "admin";
  const canVoid = !!role && CAN_VOID.includes(role);
  const canExport = !!role && CAN_EXPORT.includes(role);
  const canEditRecord = !!role && CAN_EDIT_RECORD.includes(role);
  const today = todayInTz(tz);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto text-xl font-bold">Records</h1>
        {canExport && <button ref={exportBtn} type="button" className="btn" onClick={() => setExportOpen(true)}>Export Data</button>}
      </div>
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-2">
          {([["this_month", "This month"], ["last_month", "Last month"], ["this_year", "This year"], ["custom", "Custom"]] as [Preset, string][]).map(([k, l]) => (
            <button key={k} className={preset === k ? "btn" : "btn-secondary"} onClick={() => setPreset(k)}>{l}</button>))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="input" max={today} value={range.from} onChange={(e) => { setPreset("custom"); setRange({ ...range, from: e.target.value }); }} /></div>
          <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="input" max={today} value={range.to} onChange={(e) => { setPreset("custom"); setRange({ ...range, to: e.target.value }); }} /></div>
        </div>
        <div><label className="label">Member</label><MemberPicker value={member} onChange={setMember} /></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label" htmlFor="pm">Method</label><select id="pm" className="input" value={method} onChange={(e) => setMethod(e.target.value)}><option value="">All</option>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select></div>
          <div><label className="label" htmlFor="st">Status</label><select id="st" className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="active">Active</option><option value="all">Include voided</option><option value="voided">Voided only</option></select></div>
          <div><label className="label" htmlFor="sm">SMS</label><select id="sm" className="input" value={sms} onChange={(e) => setSms(e.target.value)}><option value="">All</option><option value="sent">Sent</option><option value="failed">Failed</option><option value="pending">Pending</option><option value="skipped">Skipped</option></select></div>
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-x-6 gap-y-1">
        <p><span className="text-sm text-slate-600">Payments </span><b>{res?.count ?? "–"}</b></p>
        <p><span className="text-sm text-slate-600">Total </span><b>{res ? formatMoney(res.sum) : "–"}</b></p>
        {res && res.voided > 0 && <p className="text-sm text-slate-600">{res.voided} voided (not counted)</p>}
        {loading && <p className="text-sm text-slate-500">Loading…</p>}
      </div>

      {exportOpen && canExport && (
        <ExportDialog tz={tz} initial={{ from: range.from, to: range.to, member, includeVoided: status !== "active" }}
          onClose={() => { setExportOpen(false); setTimeout(() => exportBtn.current?.focus(), 0); }} />
      )}

      {edit && (
        <form onSubmit={saveEdit} className="card space-y-3">
          <h2 className="font-semibold">Edit record — {edit.memberName}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="ea">Amount</label><input id="ea" className="input" inputMode="decimal" value={ef.amount} onChange={(e) => setEf({ ...ef, amount: e.target.value })} /></div>
            <div><label className="label" htmlFor="ed">Date</label><input id="ed" type="date" max={today} className="input" value={ef.paymentDate} onChange={(e) => setEf({ ...ef, paymentDate: e.target.value })} /></div>
            <div><label className="label" htmlFor="em">Method</label><select id="em" className="input" value={ef.paymentMethod} onChange={(e) => setEf({ ...ef, paymentMethod: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select></div>
            <div><label className="label" htmlFor="er">Reference</label><input id="er" className="input" value={ef.reference} onChange={(e) => setEf({ ...ef, reference: e.target.value })} /></div>
          </div>
          <div>
            <p className="label" id="etm-label">Tithe month(s) <span className="font-normal text-slate-500">(required)</span></p>
            <MonthMultiSelect labelledBy="etm-label" value={ef.titheMonths} anchorMonth={(ef.titheMonths[0] ?? ef.paymentDate ?? "").slice(0, 7) || today.slice(0, 7)} onChange={(m) => setEf({ ...ef, titheMonths: m })} />
            {ef.titheMonths.length === 0 && <p role="alert" className="mt-1 text-sm text-red-700">Choose at least one tithe month.</p>}
          </div>
          <div><label className="label" htmlFor="en">Note</label><input id="en" className="input" value={ef.note} onChange={(e) => setEf({ ...ef, note: e.target.value })} /></div>
          <p className="text-xs text-slate-600">The change is recorded in the audit log. No new SMS is sent.</p>
          <div className="flex gap-2"><button className="btn">Save changes</button><button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}

      {res === null ? <p className="text-slate-500">Loading…</p> : res.rows.length === 0 ? <p className="card text-slate-600">No records match these filters.</p> : (
        <>
          {res.truncated && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">Showing the latest {res.rows.length} of {res.total} records. Totals include all of them. Narrow the filters or export to see everything.</p>}
          <ul className="space-y-2">
            {res.rows.map((r) => (
              <li key={r.id} className={`card flex flex-wrap items-center gap-2 ${r.status === "voided" ? "bg-slate-100" : ""}`}>
                <div className="mr-auto min-w-0">
                  <p className={`truncate font-medium ${r.status === "voided" ? "line-through text-slate-500" : ""}`}>{r.memberName}</p>
                  <p className="text-sm text-slate-600">{formatDmy(r.paymentDate)} · Tithe: {labelTitheMonths(parseTitheMonths(r.titheMonths))} · {METHOD_LABEL[r.method as keyof typeof METHOD_LABEL] ?? r.method}{r.reference ? ` · ${r.reference}` : ""} · SMS {r.smsStatus}</p>
                  {r.status === "voided" && <p className="text-sm font-medium text-red-700">VOIDED{r.voidReason ? `: ${r.voidReason}` : ""}</p>}
                </div>
                <p className={`font-semibold ${r.status === "voided" ? "text-slate-500 line-through" : ""}`}>{formatMoney(r.amount, r.currency)}</p>
                {r.status === "active" && r.smsStatus === "skipped" && <button className="btn-secondary" onClick={() => sendSms(r)}>Send SMS</button>}
                {r.status === "active" && (r.smsStatus === "failed" || r.smsStatus === "pending") && <button className="btn-secondary" onClick={() => sendSms(r)}>Retry SMS</button>}
                {canEditRecord && r.status === "active" && <button className="btn-secondary" onClick={() => openEdit(r)}>Edit</button>}
                {canVoid && r.status === "active" && <button className="btn-secondary" onClick={() => voidRow(r)}>Void</button>}
              </li>))}
          </ul>
        </>
      )}
    </div>
  );
}
