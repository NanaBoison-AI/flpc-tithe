"use client";
import { useEffect, useRef, useState } from "react";
import { formatDmy, maskDmy, parseDmy } from "@/lib/time";

/**
 * A date box that always reads dd/mm/yyyy, whatever the device's regional settings.
 * Type the date (slashes are added for you) or tap the calendar button.
 * `value` / `onChange` use ISO (YYYY-MM-DD) so the rest of the app is unchanged; onChange("") means "not a complete, valid date yet".
 */
export function DateField({ id, value, onChange, min, max, className = "" }: { id: string; value: string; onChange: (iso: string) => void; min?: string; max?: string; className?: string }) {
  const [text, setText] = useState(value ? formatDmy(value) : "");
  const picker = useRef<HTMLInputElement>(null);

  // Keep the visible text in step when the page changes the value (e.g. a preset like "This month").
  useEffect(() => {
    if (value && parseDmy(text) !== value) setText(formatDmy(value));
    else if (!value && parseDmy(text)) setText("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function type(raw: string) {
    const masked = maskDmy(raw);
    setText(masked);
    onChange(parseDmy(masked) ?? "");
  }
  function openCalendar() {
    const el = picker.current as (HTMLInputElement & { showPicker?: () => void }) | null;
    if (!el) return;
    try { el.showPicker ? el.showPicker() : el.click(); } catch { el.click(); }
  }
  const invalid = text.length === 10 && !parseDmy(text);

  return (
    <div className={className}>
      <div className="relative">
        <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy" maxLength={10} className="input pr-14"
          value={text} onChange={(e) => type(e.target.value)} aria-invalid={invalid} aria-describedby={invalid ? `${id}-err` : undefined} />
        <button type="button" onClick={openCalendar} aria-label="Pick a date from the calendar"
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-slate-600 hover:text-slate-900">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
        </button>
        {/* Native calendar, used only as a picker: its own text is never shown. */}
        <input ref={picker} type="date" tabIndex={-1} aria-hidden="true" min={min} max={max} value={value || ""}
          onChange={(e) => { if (e.target.value) { onChange(e.target.value); setText(formatDmy(e.target.value)); } }}
          className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0" />
      </div>
      {invalid && <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-red-700">Enter a real date as dd/mm/yyyy.</p>}
    </div>
  );
}
