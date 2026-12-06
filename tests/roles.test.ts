import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("server-only", () => ({}));
import { createFakeDb } from "./helpers/fakeDb";

let fake = createFakeDb();
vi.mock("@/lib/firebase/admin", () => ({
  adminDb: () => fake.db,
  adminAuth: () => ({ verifyIdToken: async (t: string) => ({ uid: t, email: `${t}@church.org` }) }), // the token IS the uid in tests
}));

import { STAFF, CAN_VOID, CAN_EDIT_MEMBER, CAN_EDIT_RECORD, CAN_VIEW_UNPAID, CAN_MANAGE_SMS, CAN_EXPORT, isRole } from "@/lib/auth/roles";
import { _resetRoleCache } from "@/lib/auth/server";
import { invalidateSettings } from "@/lib/settings";
import { PATCH as patchMember } from "@/app/api/members/[id]/route";
import { POST as createMember } from "@/app/api/members/route";
import { POST as importMembers } from "@/app/api/members/import/route";
import { POST as voidTithe } from "@/app/api/tithes/[id]/void/route";
import { PATCH as editTithe } from "@/app/api/tithes/[id]/route";
import { GET as unpaidReport } from "@/app/api/reports/unpaid/route";
import { GET as exportsRoute } from "@/app/api/exports/route";
import { GET as smsLogs } from "@/app/api/sms/logs/route";
import { PUT as putTemplate } from "@/app/api/templates/route";
import { GET as audit } from "@/app/api/audit/route";
import { GET as adminSettings, PUT as putAdminSettings } from "@/app/api/admin/settings/route";
import { GET as templates } from "@/app/api/templates/route";
import { GET as balance } from "@/app/api/sms/balance/route";
import { GET as records } from "@/app/api/records/route";
import { GET as me } from "@/app/api/me/route";
import { GET as listMembers } from "@/app/api/members/route";
import { POST as saveTithes } from "@/app/api/tithes/route";

describe("permission sets", () => {
  it("finance: void + edit member, but no unpaid report", () => {
    expect(CAN_VOID).toEqual(expect.arrayContaining(["admin", "finance"])); expect(CAN_VOID).not.toContain("recorder");
    expect(CAN_EDIT_MEMBER).toEqual(expect.arrayContaining(["admin", "finance"])); expect(CAN_EDIT_MEMBER).not.toContain("recorder");
    expect(CAN_VIEW_UNPAID).not.toContain("finance"); expect(STAFF).toContain("finance");
  });
  it("finance can edit records; recorder cannot", () => { expect(CAN_EDIT_RECORD).toEqual(expect.arrayContaining(["admin", "finance"])); expect(CAN_EDIT_RECORD).not.toContain("recorder"); });
  it("SMS pages: admin + finance; export: admin + finance (never recorder)", () => {
    expect(CAN_MANAGE_SMS).toEqual(["admin", "finance"]); expect(CAN_EXPORT).toEqual(["admin", "finance"]);
    expect(CAN_EXPORT).not.toContain("recorder"); expect(CAN_MANAGE_SMS).not.toContain("recorder");
  });
  it("isRole", () => { expect(isRole("finance")).toBe(true); expect(isRole("root")).toBe(false); });
});

const call = (h: any, uid: string, opts: { method?: string; body?: unknown; url?: string; id?: string } = {}) =>
  h(new Request(opts.url ?? "http://x/api", { method: opts.method ?? "GET", headers: { authorization: `Bearer ${uid}`, "content-type": "application/json" }, body: opts.body ? JSON.stringify(opts.body) : undefined }),
    { params: Promise.resolve({ id: opts.id ?? "m1" }) });

beforeEach(() => {
  fake = createFakeDb(); _resetRoleCache(); invalidateSettings();
  for (const r of ["admin", "recorder", "finance"]) fake.store("users").set(r, { role: r });
  fake.store("members").set("m1", { fullName: "Ama Mensah", nameLower: "ama mensah", phone: "233241234567", status: "active" });
  fake.store("tithes").set("t1", { memberId: "m1", memberNameSnapshot: "Ama", phoneSnapshot: "233241234567", amount: 1000, currency: "GHS", paymentDate: "2026-03-01", paymentMethod: "cash", status: "active", smsStatus: "skipped" });
});

describe("tithe month through the real API", () => {
  const today = new Date().toISOString().slice(0, 10);
  const entry = (o: Record<string, unknown> = {}) => ({ clientKey: "k".repeat(20) + Math.random().toString(36).slice(2, 8), memberId: "m1", amount: "100", paymentDate: today, paymentMethod: "cash", notify: false, ...o });
  it("is required: a save without it is refused and nothing is stored", async () => {
    const r = await call(saveTithes, "recorder", { method: "POST", body: { entries: [entry()] } });
    expect(r.status).toBe(400); expect(JSON.stringify(await r.json())).toContain("tithe");
    const r2 = await call(saveTithes, "recorder", { method: "POST", body: { entries: [entry({ titheMonths: [] })] } });
    expect(r2.status).toBe(400);
    expect([...fake.store("tithes").keys()]).toEqual(["t1"]); // only the seeded record
  });
  it("is saved as one string, sorted", async () => {
    const r = await call(saveTithes, "recorder", { method: "POST", body: { entries: [entry({ titheMonths: ["2026-02", "2026-01"] })] } });
    expect(r.status).toBe(200);
    const saved = [...fake.store("tithes").values()].find((x) => x.titheMonths);
    expect(saved?.titheMonths).toBe("2026-01,2026-02");
  });
  it("finance can change it on an existing record, and the change is audited (old record = its payment month)", async () => {
    const r = await call(editTithe, "finance", { method: "PATCH", id: "t1", body: { titheMonths: ["2026-02", "2026-03"] } });
    expect(r.status).toBe(200); expect(fake.store("tithes").get("t1")!.titheMonths).toBe("2026-02,2026-03");
    const a = [...fake.store("auditLogs").values()].find((x) => x.action === "edit");
    expect(a?.details.changes.titheMonths).toEqual({ from: "2026-03", to: "2026-02,2026-03" });
    expect((await call(editTithe, "finance", { method: "PATCH", id: "t1", body: { titheMonths: [] } })).status).toBe(400);
  });
});

describe("member counts", () => {
  it("returns active/inactive/total for the whole directory, and how many match beyond the page limit", async () => {
    fake.store("members").set("m2", { fullName: "Kofi Old", nameLower: "kofi old", phone: "233201111111", status: "inactive" });
    fake.store("members").set("m3", { fullName: "Esi Mensah", nameLower: "esi mensah", phone: "233501112222", status: "active" });
    const all = await (await call(listMembers, "finance", { url: "http://x/api/members?status=all&limit=2" })).json();
    expect(all.counts).toEqual({ active: 2, inactive: 1, total: 3 });
    expect(all.matched).toBe(3); expect(all.members).toHaveLength(2); // 3 match, only 2 returned
    const act = await (await call(listMembers, "recorder", { url: "http://x/api/members?status=active" })).json();
    expect(act.matched).toBe(2); expect(act.counts.total).toBe(3); // counts ignore the filter
    const q = await (await call(listMembers, "admin", { url: "http://x/api/members?status=all&q=mensah" })).json();
    expect(q.matched).toBe(2); expect(q.counts.total).toBe(3);
  });
});

describe("finance role, enforced on the server", () => {
  it("can edit a member's details", async () => {
    const r = await call(patchMember, "finance", { method: "PATCH", body: { fullName: "Ama K. Mensah", phone: "0200000001" } });
    expect(r.status).toBe(200); expect(fake.store("members").get("m1")).toMatchObject({ fullName: "Ama K. Mensah", phone: "233200000001" });
  });
  it("can deactivate and reactivate a member", async () => {
    expect((await call(patchMember, "finance", { method: "PATCH", body: { status: "inactive" } })).status).toBe(200); expect(fake.store("members").get("m1")!.status).toBe("inactive");
    expect((await call(patchMember, "finance", { method: "PATCH", body: { status: "active" } })).status).toBe(200); expect(fake.store("members").get("m1")!.status).toBe("active");
  });
  it("recorder cannot deactivate a member", async () => { expect((await call(patchMember, "recorder", { method: "PATCH", body: { status: "inactive" } })).status).toBe(403); expect(fake.store("members").get("m1")!.status).toBe("active"); });
  it("recorder cannot edit a member", async () => { expect((await call(patchMember, "recorder", { method: "PATCH", body: { fullName: "X Y" } })).status).toBe(403); });

  it("can void a record (reason required), and it is audited", async () => {
    expect((await call(voidTithe, "finance", { method: "POST", id: "t1", body: { reason: " " } })).status).toBe(400);
    const r = await call(voidTithe, "finance", { method: "POST", id: "t1", body: { reason: "Entered twice" } });
    expect(r.status).toBe(200); expect(fake.store("tithes").get("t1")).toMatchObject({ status: "voided", voidReason: "Entered twice", voidedBy: { uid: "finance" } });
    expect([...fake.store("auditLogs").values()].some((a) => a.action === "void")).toBe(true);
  });
  it("recorder cannot void", async () => { expect((await call(voidTithe, "recorder", { method: "POST", id: "t1", body: { reason: "x y z" } })).status).toBe(403); expect(fake.store("tithes").get("t1")!.status).toBe("active"); });
  it("can edit a record, and the change is audited with before/after", async () => {
    const r = await call(editTithe, "finance", { method: "PATCH", id: "t1", body: { amount: "25.50", note: "Corrected" } });
    expect(r.status).toBe(200); expect(fake.store("tithes").get("t1")).toMatchObject({ amount: 2550, note: "Corrected", updatedBy: { uid: "finance" } });
    const a = [...fake.store("auditLogs").values()].find((x) => x.action === "edit");
    expect(a?.details.changes.amount).toEqual({ from: 1000, to: 2550 });
  });
  it("cannot edit a voided record", async () => {
    await call(voidTithe, "finance", { method: "POST", id: "t1", body: { reason: "Duplicate entry" } });
    expect((await call(editTithe, "finance", { method: "PATCH", id: "t1", body: { amount: "5" } })).status).toBe(409);
  });
  it("recorder cannot edit a record", async () => { expect((await call(editTithe, "recorder", { method: "PATCH", id: "t1", body: { amount: "5" } })).status).toBe(403); });
  it("cannot import members (admin only)", async () => { expect((await call(importMembers, "finance", { method: "POST", body: { csv: "name,phone\nA B,0241230000" } })).status).toBe(403); });

  it("is blocked from Not paid, Audit log, Settings and SMS balance", async () => {
    expect((await call(unpaidReport, "finance", { url: "http://x/api?month=2026-03" })).status).toBe(403);
    expect((await call(exportsRoute, "finance", { url: "http://x/api?type=unpaid&format=csv&month=2026-03" })).status).toBe(403);
    for (const h of [audit, adminSettings, balance]) expect((await call(h, "finance")).status).toBe(403);
    expect((await call(putAdminSettings, "finance", { method: "PUT", body: { churchName: "X", timezone: "Africa/Accra", defaultCurrency: "GHS" } })).status).toBe(403);
  });
  it("can open SMS logs and SMS templates, and save a template (audited)", async () => {
    expect((await call(smsLogs, "finance")).status).toBe(200);
    expect((await call(templates, "finance")).status).toBe(200);
    expect((await call(putTemplate, "finance", { method: "PUT", body: { kind: "month", month: "2026-03", body: "Thanks {firstName} for {month}" } })).status).toBe(200);
    expect(fake.store("smsTemplates").get("2026-03")).toMatchObject({ body: "Thanks {firstName} for {month}", updatedBy: "finance@church.org" });
    expect([...fake.store("auditLogs").values()].some((a) => a.action === "template_change")).toBe(true);
    expect((await call(putTemplate, "finance", { method: "PUT", body: { kind: "default", body: "Hi {bogus}" } })).status).toBe(400);
  });
  it("recorders still cannot open SMS logs or templates", async () => {
    expect((await call(smsLogs, "recorder")).status).toBe(403); expect((await call(templates, "recorder")).status).toBe(403);
    expect((await call(putTemplate, "recorder", { method: "PUT", body: { kind: "default", body: "Hi {name}" } })).status).toBe(403);
  });
  it("export: recorders are refused for every export type; finance and admin are allowed", async () => {
    const url = (t: string) => `http://x/api?type=${t}&format=csv&from=2026-03-01&to=2026-03-31&month=2026-03&memberId=m1`;
    for (const t of ["period", "member", "unpaid"]) expect((await call(exportsRoute, "recorder", { url: url(t) })).status).toBe(403);
    for (const who of ["finance", "admin"]) { const r = await call(exportsRoute, who, { url: url("period") }); expect(r.status).toBe(200); expect(r.headers.get("content-type")).toContain("text/csv"); expect(r.headers.get("cache-control")).toBe("no-store"); }
    expect((await call(exportsRoute, "admin", { url: url("unpaid") })).status).toBe(200);
  });
  it("can still use the normal staff features", async () => {
    expect((await call(me, "finance")).status).toBe(200);
    expect((await call(records, "finance", { url: "http://x/api?from=2026-03-01&to=2026-03-31" })).status).toBe(200);
    expect((await call(createMember, "finance", { method: "POST", body: { fullName: "New Person", phone: "0245550000" } })).status).toBe(201);
  });
  it("the same endpoints stay open to admin and recorder where intended", async () => {
    expect((await call(unpaidReport, "recorder", { url: "http://x/api?month=2026-03" })).status).toBe(200);
    expect((await call(unpaidReport, "admin", { url: "http://x/api?month=2026-03" })).status).toBe(200);
    expect((await call(smsLogs, "recorder")).status).toBe(403);
  });
  it("a user with no role document gets 403 everywhere", async () => { expect((await call(records, "stranger", { url: "http://x/api?from=2026-03-01&to=2026-03-31" })).status).toBe(403); });
});
