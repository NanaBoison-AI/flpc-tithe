import { describe, it, expect } from "vitest";
import { normalizeMonths, serializeTitheMonths, parseTitheMonths, titheMonthsOf, labelTitheMonths, formatMonthList, yearOfMonths } from "@/lib/tithes/months";

describe("tithe months", () => {
  it("normalizes: valid, unique, oldest first", () => {
    expect(normalizeMonths(["2026-04", "2026-03", "2026-04", "bad", "2026-13", "2026-3", " 2025-12 "])).toEqual(["2025-12", "2026-03", "2026-04"]);
  });
  it("stores as ONE string and reads it back", () => {
    expect(serializeTitheMonths(["2026-04", "2026-03"])).toBe("2026-03,2026-04");
    expect(parseTitheMonths("2026-03,2026-04")).toEqual(["2026-03", "2026-04"]);
    expect(parseTitheMonths("")).toEqual([]); expect(parseTitheMonths(undefined)).toEqual([]); expect(parseTitheMonths("junk")).toEqual([]);
  });
  it("older records fall back to the payment-date month", () => {
    expect(titheMonthsOf("2026-03-08", undefined)).toEqual(["2026-03"]); expect(titheMonthsOf("2026-03-08", "")).toEqual(["2026-03"]);
    expect(titheMonthsOf("2026-03-08", "2025-12")).toEqual(["2025-12"]);
  });
  it("labels with the year for screens and exports", () => { expect(labelTitheMonths(["2026-04", "2026-03"])).toBe("March 2026, April 2026"); });
  it("SMS {month}: one, two, many, and across years", () => {
    expect(formatMonthList(["2026-03"])).toBe("March");
    expect(formatMonthList(["2026-04", "2026-03"])).toBe("March and April");
    expect(formatMonthList(["2026-01", "2026-02", "2026-03"])).toBe("January, February and March");
    expect(formatMonthList(["2026-01", "2025-12"])).toBe("December 2025 and January 2026");
    expect(formatMonthList([])).toBe("");
  });
  it("SMS {year} is the latest tithe month's year", () => { expect(yearOfMonths(["2025-12", "2026-01"])).toBe("2026"); expect(yearOfMonths(["2026-03"])).toBe("2026"); expect(yearOfMonths([])).toBe(""); });
});
