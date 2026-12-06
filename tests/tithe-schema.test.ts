import { describe, it, expect } from "vitest";
import { titheEntry, titheBatch, titheVoid, titheEdit } from "@/lib/tithes/schema";

const base = { memberId: "m1", amount: "1,250.50", paymentDate: "2026-03-08", titheMonths: ["2026-03"], paymentMethod: "cash", clientKey: "abcdefghijklmnop1234" };
describe("tithe schema", () => {
  it("converts amount to pesewas", () => expect(titheEntry.parse(base).amount).toBe(125050));
  it("defaults notify=true, strips empty optionals", () => { const r = titheEntry.parse({ ...base, reference: "  ", note: "" }); expect(r.notify).toBe(true); expect(r.reference).toBeUndefined(); });
  it.each(["0", "-5", "abc", "1000000000"])("rejects amount %s", (a) => expect(titheEntry.safeParse({ ...base, amount: a }).success).toBe(false));
  it("rejects bad date / method / key", () => {
    expect(titheEntry.safeParse({ ...base, paymentDate: "2026-13-45" }).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, paymentMethod: "bitcoin" }).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, clientKey: "short" }).success).toBe(false);
  });
  it("tithe month is required: at least one valid month", () => {
    const { titheMonths: _t, ...none } = base;
    expect(titheEntry.safeParse(none).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, titheMonths: [] }).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, titheMonths: ["2026-13"] }).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, titheMonths: ["March"] }).success).toBe(false);
    expect(titheEntry.safeParse({ ...base, titheMonths: Array.from({ length: 25 }, (_, i) => `20${10 + i}-01`) }).success).toBe(false);
  });
  it("tithe months are de-duplicated and sorted; edit may change them", () => {
    expect(titheEntry.parse({ ...base, titheMonths: ["2026-04", "2026-03", "2026-04"] }).titheMonths).toEqual(["2026-03", "2026-04"]);
    expect(titheEdit.parse({ titheMonths: ["2026-05"] }).titheMonths).toEqual(["2026-05"]);
    expect(titheEdit.safeParse({ titheMonths: [] }).success).toBe(false);
  });
  it("batch limits", () => { expect(titheBatch.safeParse({ entries: [] }).success).toBe(false); expect(titheBatch.safeParse({ entries: [base] }).success).toBe(true); });
  it("void needs a reason", () => { expect(titheVoid.safeParse({ reason: " " }).success).toBe(false); expect(titheVoid.safeParse({ reason: "Wrong amount" }).success).toBe(true); });
  it("edit needs at least one field", () => { expect(titheEdit.safeParse({}).success).toBe(false); expect(titheEdit.parse({ amount: "10" }).amount).toBe(1000); });
});
