// "Tithe month(s)": which month(s) a payment is FOR, which can differ from the payment date.
// Stored on the tithe as ONE STRING of YYYY-MM keys, oldest first, comma-separated: "2026-03,2026-04".
import { monthName } from "@/lib/time";

export const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Valid, unique, oldest-first. */
export function normalizeMonths(keys: readonly string[]): string[] {
  return [...new Set(keys.map((k) => k.trim()).filter((k) => MONTH_KEY.test(k)))].sort();
}
export const serializeTitheMonths = (keys: readonly string[]) => normalizeMonths(keys).join(",");
export const parseTitheMonths = (s: string | null | undefined) => normalizeMonths((s ?? "").split(","));

/** Older records have no tithe month: they count for the month of their payment date. */
export function titheMonthsOf(paymentDate: string, stored?: string | null): string[] {
  const m = parseTitheMonths(stored);
  return m.length ? m : [paymentDate.slice(0, 7)];
}

const withYear = (k: string) => `${monthName(k)} ${k.slice(0, 4)}`;

/** For screens and exports, always with the year: "March 2026" or "January 2026, February 2026". */
export const labelTitheMonths = (keys: readonly string[]) => normalizeMonths(keys).map(withYear).join(", ");

/**
 * For the SMS {month} placeholder: month NAMES only, never a year.
 * "March", "January and February", "January, February and March".
 */
export function formatMonthList(keys: readonly string[]): string {
  const names = [...new Set(normalizeMonths(keys).map((k) => monthName(k)))]; // same month in two years is named once
  if (!names.length) return "";
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
