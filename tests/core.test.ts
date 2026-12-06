import { describe, it, expect } from "vitest";
import { formatMoney, cediToPesewas } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";
import { monthRange, presetRange, dateInTz, isFutureDate, shiftMonth } from "@/lib/time";
import { renderTemplate, findUnknownPlaceholders, smsStats } from "@/lib/sms/template";

describe("money", () => {
  it("formats", () => { expect(formatMoney(125000)).toBe("GHS 1,250.00"); expect(formatMoney(5)).toBe("GHS 0.05"); });
  it("converts without float drift", () => { expect(cediToPesewas("19.99")).toBe(1999); expect(cediToPesewas("1,250")).toBe(125000); });
  it("rejects bad", () => { expect(() => cediToPesewas("0")).toThrow(); expect(() => cediToPesewas("abc")).toThrow(); });
});
describe("phone", () => {
  it.each([["0241234567","233241234567"],["+233 24 123 4567","233241234567"],["241234567","233241234567"],["233241234567","233241234567"],["00233241234567","233241234567"]])("%s", (i,o) => expect(normalizePhone(i)).toBe(o));
  it("rejects invalid", () => { expect(normalizePhone("12345")).toBeNull(); expect(normalizePhone("abc")).toBeNull(); });
});
describe("time", () => {
  it("buckets by Accra tz (UTC)", () => { expect(dateInTz(new Date("2026-03-31T23:30:00Z"), "Africa/Accra")).toBe("2026-03-31"); });
  it("respects non-UTC tz month boundary", () => { expect(dateInTz(new Date("2026-03-31T23:30:00Z"), "Africa/Lagos")).toBe("2026-04-01"); });
  it("month ranges", () => { expect(monthRange("2024-02")).toEqual({ from: "2024-02-01", to: "2024-02-29" }); expect(shiftMonth("2026-01", -1)).toBe("2025-12"); });
  it("presets", () => { const now = new Date("2026-01-15T10:00:00Z"); expect(presetRange("last_month","Africa/Accra",now)).toEqual({ from: "2025-12-01", to: "2025-12-31" }); expect(presetRange("this_year","Africa/Accra",now).from).toBe("2026-01-01"); });
  it("future date", () => { const now = new Date("2026-01-15T10:00:00Z"); expect(isFutureDate("2026-01-16","Africa/Accra",now)).toBe(true); expect(isFutureDate("2026-01-15","Africa/Accra",now)).toBe(false); });
});
describe("template: {month} follows the tithe month(s); {year} and {date} follow the payment date", () => {
  const v = { fullName: "Ama Mensah", amount: 20000, totalThisMonth: 50000, currency: "GHS", paymentDate: "2026-01-05", churchName: "FLPC" };
  it("defaults to the payment date's month when no tithe month is given", () => expect(renderTemplate("{month} {year}", v)).toBe("January 2026"));
  it("{month} is the tithe month name only, even when paid in a different month or year", () => {
    expect(renderTemplate("{month}", { ...v, titheMonths: ["2025-12"] })).toBe("December");
    expect(renderTemplate("{month}", { ...v, titheMonths: ["2026-01", "2026-02", "2026-03"] })).toBe("January, February and March");
  });
  it("{year} stays the payment date's year; the month never carries a year", () => {
    expect(renderTemplate("{month} {year}", { ...v, titheMonths: ["2025-12"] })).toBe("December 2026");
    expect(renderTemplate("{month}|{year}", { ...v, titheMonths: ["2025-12", "2026-01"] })).toBe("December and January|2026");
  });
  it("{date} is still the payment date", () => expect(renderTemplate("{date}", { ...v, titheMonths: ["2025-12"] })).toBe("05/01/2026"));
});
describe("template", () => {
  const v = { fullName: "Ama Mensah", amount: 20000, totalThisMonth: 50000, currency: "GHS", paymentDate: "2026-03-08", churchName: "FLPC" };
  it("renders", () => expect(renderTemplate("Hi {firstName}, {currency} {amount} on {date} ({month} {year}). Total {total_this_month}. {churchName}", v)).toBe("Hi Ama, GHS 200.00 on 08/03/2026 (March 2026). Total 500.00. FLPC"));
  it("flags unknown", () => expect(findUnknownPlaceholders("{name} {foo} {bar}")).toEqual(["foo","bar"]));
  it("segments", () => { expect(smsStats("a".repeat(160)).segments).toBe(1); expect(smsStats("a".repeat(161)).segments).toBe(2); expect(smsStats("é".repeat(10)).encoding).toBe("GSM-7"); expect(smsStats("😀").encoding).toBe("Unicode"); expect(smsStats("a".repeat(71)+"😀").segments).toBe(2); });
});
import { dayStartUtc, dayEndUtc } from "@/lib/time";
import { formatDmy } from "@/lib/time";
describe("SMS date format", () => {
  it("is day/month/year", () => { expect(formatDmy("2026-03-08")).toBe("08/03/2026"); expect(formatDmy("2026-12-31")).toBe("31/12/2026"); });
  it("the {date} placeholder uses it, while {month} and {year} are unchanged", () => {
    const out = renderTemplate("{date} | {month} | {year}", { fullName: "A B", amount: 100, totalThisMonth: 100, currency: "GHS", paymentDate: "2026-01-05", churchName: "C" });
    expect(out).toBe("05/01/2026 | January | 2026");
  });
});
describe("tz day bounds", () => {
  it("Accra = UTC", () => { expect(dayStartUtc("2026-03-01", "Africa/Accra").toISOString()).toBe("2026-03-01T00:00:00.000Z"); });
  it("Lagos (UTC+1)", () => { expect(dayStartUtc("2026-03-01", "Africa/Lagos").toISOString()).toBe("2026-02-28T23:00:00.000Z"); expect(dayEndUtc("2026-03-01", "Africa/Lagos").toISOString()).toBe("2026-03-01T23:00:00.000Z"); });
  it("DST zone", () => { expect(dayStartUtc("2026-07-01", "America/New_York").toISOString()).toBe("2026-07-01T04:00:00.000Z"); });
});
import { summarizeMonth } from "@/lib/dashboard";
import { formatDateTime } from "@/lib/time";
describe("dashboard + display time", () => {
  const r = (o: any) => ({ id: "x", paymentDate: "2026-03-08", memberId: "m1", memberName: "A", phone: "", amount: 1000, currency: "GHS", method: "cash", status: "active", smsStatus: "sent", recordedBy: "", ...o });
  it("summarizes, ignoring voided and counting distinct payers", () => {
    expect(summarizeMonth([r({}), r({ amount: 500 }), r({ memberId: "m2", paymentDate: "2026-03-02" }), r({ status: "voided", amount: 9999 })] as any, "2026-03-08"))
      .toEqual({ monthTotal: 2500, monthCount: 3, payers: 2, todayCount: 2, todayTotal: 1500 });
  });
  it("formats in church tz", () => { expect(formatDateTime("2026-03-31T23:30:00Z", "Africa/Lagos")).toBe("01/04/2026, 00:30"); expect(formatDateTime(null)).toBe(""); });
});

import { monthLabel } from "@/lib/time";
describe("display helpers", () => {
  it("formatDmy converts ISO dates for display and tolerates empty or odd input", () => {
    expect(formatDmy("2026-03-08")).toBe("08/03/2026"); expect(formatDmy("")).toBe(""); expect(formatDmy(undefined)).toBe(""); expect(formatDmy(null)).toBe(""); expect(formatDmy("not a date")).toBe("not a date");
  });
  it("monthLabel", () => { expect(monthLabel("2026-03")).toBe("March 2026"); });
});
