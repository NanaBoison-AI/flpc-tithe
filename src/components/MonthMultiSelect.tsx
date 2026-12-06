"use client";
import { useEffect, useState } from "react";
import { monthName } from "@/lib/time";
import { labelTitheMonths, normalizeMonths } from "@/lib/tithes/months";

const MIN_YEAR = 2015;
const NUMS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));

/**
 * Pick one or several months (YYYY-MM keys), across any years.
 * Selected months show as removable tags; the grid below shows one year at a time.
 * `anchorMonth` is the year the grid opens on (the payment date's month).
 */
export function MonthMultiSelect({ value, onChange, anchorMonth, labelledBy }: { value: string[]; onChange: (keys: string[]) => void; anchorMonth: string; labelledBy?: string }) {
  const anchorYear = Number(anchorMonth.slice(0, 4)) || new Date().getFullYear();
  const [year, setYear] = useState(anchorYear);
  useEffect(() => { setYear(anchorYear); }, [anchorYear]);
  const maxYear = new Date().getFullYear() + 2;
  const selected = new Set(value);

  function toggle(key: string) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key); else next.add(key);
    onChange(normalizeMonths([...next]));
  }

  return (
    <div role="group" aria-labelledby={labelledBy} className="space-y-2">
      <ul className="flex min-h-9 flex-wrap gap-1.5" aria-label="Selected tithe months">
        {value.length === 0 && <li className="self-center text-sm text-slate-500">None selected</li>}
        {normalizeMonths(value).map((k) => (
          <li key={k}>
            <button type="button" onClick={() => toggle(k)} aria-label={`Remove ${labelTitheMonths([k])}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand-300 bg-brand-50 px-3 text-sm font-medium text-brand-800">
              {labelTitheMonths([k])} <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border bg-white/70 p-2" style={{ borderColor: "rgba(184, 0, 12, 0.18)" }}>
        <div className="mb-1 flex items-center justify-between">
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-lg text-lg text-slate-700 hover:bg-slate-100 disabled:opacity-30" disabled={year <= MIN_YEAR} onClick={() => setYear((y) => y - 1)} aria-label="Previous year">‹</button>
          <span className="font-semibold tabular-nums" aria-live="polite">{year}</span>
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-lg text-lg text-slate-700 hover:bg-slate-100 disabled:opacity-30" disabled={year >= maxYear} onClick={() => setYear((y) => y + 1)} aria-label="Next year">›</button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {NUMS.map((mm) => {
            const key = `${year}-${mm}`; const on = selected.has(key);
            return (
              <button key={key} type="button" aria-pressed={on} aria-label={labelTitheMonths([key])} onClick={() => toggle(key)}
                className={`min-h-11 rounded-lg border text-sm font-medium transition ${on ? "border-brand-600 bg-brand-50 font-semibold text-brand-800" : "bg-white/80 text-slate-700 hover:bg-white"}`}
                style={on ? undefined : { borderColor: "rgba(184, 0, 12, 0.18)" }}>
                {monthName(key).slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
