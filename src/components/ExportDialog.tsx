"use client";
import { useEffect, useRef, useState } from "react";
import { MemberPicker, type PickedMember } from "@/components/MemberPicker";
import { downloadExport } from "@/lib/download";
import { presetRange, todayInTz, formatDmy } from "@/lib/time";

type Kind = "period" | "member";
type Format = "csv" | "xlsx" | "pdf";
type Preset = "this_month" | "last_month" | "this_year" | "custom";
const FORMATS: { id: Format; name: string; hint: string }[] = [
  { id: "pdf", name: "PDF", hint: "Print-ready. Best for statements to give to a member." },
  { id: "xlsx", name: "Excel (XLSX)", hint: "Opens in Excel or Google Sheets, with a summary sheet." },
  { id: "csv", name: "CSV", hint: "Plain data file for other software." },
];
const STEPS = ["What to export", "Period", "Format"];

/** Step-by-step export wizard. Mount it only while open so each opening starts fresh. */
export function ExportDialog({ onClose, tz, initial }: { onClose: () => void; tz: string; initial: { from: string; to: string; member: PickedMember | null; includeVoided: boolean } }) {
  const today = todayInTz(tz);
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState<Kind>(initial.member ? "member" : "period");
  const [preset, setPreset] = useState<Preset>("custom");
  const [range, setRange] = useState({ from: initial.from, to: initial.to });
  const [member, setMember] = useState<PickedMember | null>(initial.member);
  const [includeVoided, setIncludeVoided] = useState(initial.includeVoided);
  const [format, setFormat] = useState<Format>("xlsx");
  const [state, setState] = useState<"idle" | "working" | "done">("idle");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const working = state === "working";

  // Esc closes (unless a file is being prepared), page scroll is locked, Tab stays inside the dialog.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    box.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape" && !working) { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab") return;
    const f = [...(box.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), select, a[href]") ?? [])].filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  const periodError = !range.from || !range.to ? "Choose both dates." : range.from > range.to ? "'From' must not be after 'To'." : range.to > today ? "The end date cannot be in the future." : "";
  const step2Error = periodError || (kind === "member" && !member ? "Choose the member for the statement." : "");

  function pick(p: Preset) { setPreset(p); if (p !== "custom") setRange(presetRange(p, tz)); }
  async function download() {
    setState("working"); setError("");
    const err = await downloadExport({ type: kind, format, from: range.from, to: range.to, includeVoided: String(includeVoided), ...(kind === "member" ? { memberId: member!.id } : {}) });
    if (err) { setError(err); setState("idle"); } else setState("done");
  }

  const summary = [kind === "period" ? "All members who paid" : `Statement for ${member?.fullName ?? "…"}`, `${formatDmy(range.from)} to ${formatDmy(range.to)}`, FORMATS.find((f) => f.id === format)!.name, includeVoided ? "voided records included (marked)" : "voided records excluded"];

  return (
    <div className="!mt-0 fixed inset-0 z-50 flex items-end justify-center sm:items-center" onKeyDown={onKeyDown}>{/* !mt-0: a parent's space-y-* margin would otherwise push this full-screen layer down */}
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={() => !working && onClose()} />
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="export-title" className="relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-start justify-between gap-2 border-b p-4">
          <div>
            <h2 id="export-title" className="text-lg font-bold">Export data</h2>
            {state !== "done" && <p className="text-sm text-slate-600" aria-live="polite">Step {step} of 3 · {STEPS[step - 1]}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={working} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {state !== "done" && <div className="flex gap-1 px-4 pt-3" aria-hidden="true">{STEPS.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-brand-600" : "bg-slate-200"}`} />)}</div>}

        <div className="overflow-y-auto p-4">
          {state === "done" ? (
            <div className="space-y-3 text-center" role="status">
              <p className="text-4xl" aria-hidden="true">✅</p>
              <p className="text-lg font-semibold">Export downloaded</p>
              <p className="text-sm text-slate-600">{summary.join(" · ")}</p>
              <p className="text-sm text-slate-600">Check your Downloads folder. The export was recorded in the audit log.</p>
            </div>
          ) : step === 1 ? (
            <fieldset className="space-y-3">
              <legend className="mb-1 font-medium">What do you want to export?</legend>
              {([["period", "All members who paid", "Every payment in the period, with a summary and a subtotal for each member."], ["member", "One member's statement", "A statement for a single member: their name, the period, their payments and the total."]] as [Kind, string, string][]).map(([k, t, d]) => (
                <label key={k} className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 ${kind === k ? "border-brand-600 bg-brand-50" : "border-slate-300"}`}>
                  <input type="radio" name="kind" className="mt-1 h-5 w-5" checked={kind === k} onChange={() => setKind(k)} data-autofocus={kind === k ? "" : undefined} />
                  <span><span className="block font-medium">{t}</span><span className="block text-sm text-slate-600">{d}</span></span>
                </label>))}
            </fieldset>
          ) : step === 2 ? (
            <div className="space-y-4">
              <div>
                <p className="label">Period</p>
                <div className="flex flex-wrap gap-2">
                  {([["this_month", "This month"], ["last_month", "Last month"], ["this_year", "This year"], ["custom", "Custom"]] as [Preset, string][]).map(([k, l]) => (
                    <button key={k} type="button" data-autofocus={k === preset ? "" : undefined} aria-pressed={preset === k} className={preset === k ? "btn" : "btn-secondary"} onClick={() => pick(k)}>{l}</button>))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div><label className="label" htmlFor="ex-from">From</label><input id="ex-from" type="date" className="input" max={today} value={range.from} onChange={(e) => { setPreset("custom"); setRange({ ...range, from: e.target.value }); }} /></div>
                  <div><label className="label" htmlFor="ex-to">To</label><input id="ex-to" type="date" className="input" max={today} value={range.to} onChange={(e) => { setPreset("custom"); setRange({ ...range, to: e.target.value }); }} /></div>
                </div>
              </div>
              {kind === "member" && <div><p className="label">Member</p><MemberPicker value={member} onChange={setMember} /></div>}
              <label className="flex min-h-12 items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={includeVoided} onChange={(e) => setIncludeVoided(e.target.checked)} /><span>Include voided records<span className="block text-sm text-slate-600">They are clearly marked and never counted in totals.</span></span></label>
              {step2Error && <p role="alert" className="text-sm text-red-700">{step2Error}</p>}
            </div>
          ) : (
            <div className="space-y-3">
              <fieldset className="space-y-2">
                <legend className="mb-1 font-medium">Choose a file format</legend>
                {FORMATS.map((f) => (
                  <label key={f.id} className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 ${format === f.id ? "border-brand-600 bg-brand-50" : "border-slate-300"}`}>
                    <input type="radio" name="format" className="mt-1 h-5 w-5" checked={format === f.id} onChange={() => setFormat(f.id)} data-autofocus={format === f.id ? "" : undefined} />
                    <span><span className="block font-medium">{f.name}</span><span className="block text-sm text-slate-600">{f.hint}</span></span>
                  </label>))}
              </fieldset>
              <div className="rounded-xl bg-slate-100 p-3 text-sm"><p className="mb-1 font-medium">You are about to export</p><ul className="list-disc pl-5 text-slate-700">{summary.map((s) => <li key={s}>{s}</li>)}</ul></div>
              {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-900">{error}</p>}
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t p-4">
          {state === "done" ? (<>
            <button type="button" className="btn-secondary flex-1" data-autofocus onClick={() => { setState("idle"); setStep(1); }}>Export another</button>
            <button type="button" className="btn flex-1" onClick={onClose}>Close</button>
          </>) : (<>
            {step > 1 ? <button type="button" className="btn-secondary" disabled={working} onClick={() => { setError(""); setStep(step - 1); }}>Back</button> : <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>}
            {step < 3
              ? <button type="button" className="btn flex-1" disabled={step === 2 && !!step2Error} onClick={() => setStep(step + 1)}>Next</button>
              : <button type="button" className="btn flex-1" disabled={working} onClick={download}>{working ? "Preparing your file…" : "Download"}</button>}
          </>)}
        </div>
      </div>
    </div>
  );
}
