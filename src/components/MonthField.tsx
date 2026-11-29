"use client";
import { monthName } from "@/lib/time";

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));

/** Month picker by name ("March") and year, so there is no numeric date format to misread. value/onChange use "YYYY-MM". */
export function MonthField({ id, value, onChange, thisYear }: { id: string; value: string; onChange: (key: string) => void; thisYear: number }) {
  const [y, m] = [value.slice(0, 4), value.slice(5, 7)];
  const years = new Set<number>();
  for (let i = thisYear - 6; i <= thisYear + 1; i++) years.add(i);
  if (Number(y)) years.add(Number(y));
  return (
    <div className="flex gap-2">
      <select id={id} aria-label="Month" className="input" value={m} onChange={(e) => onChange(`${y}-${e.target.value}`)}>
        {MONTHS.map((mm) => <option key={mm} value={mm}>{monthName(`${y}-${mm}`)}</option>)}
      </select>
      <select aria-label="Year" className="input w-28 shrink-0" value={y} onChange={(e) => onChange(`${e.target.value}-${m}`)}>
        {[...years].sort((a, b) => a - b).map((yy) => <option key={yy} value={yy}>{yy}</option>)}
      </select>
    </div>
  );
}
