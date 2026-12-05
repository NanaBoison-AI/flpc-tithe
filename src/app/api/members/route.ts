import { NextResponse } from "next/server";
import { z } from "zod";
import { route, limitOrThrow } from "@/lib/auth/server";
import { audit } from "@/lib/audit";
import { memberCreate } from "@/lib/members/schema";
import { createMember, searchMembers, invalidateMemberCache } from "@/lib/members/service";
import { STAFF } from "@/lib/auth/roles";
export const runtime = "nodejs";

const query = z.object({ q: z.string().max(80).default(""), status: z.enum(["active", "inactive", "all"]).default("active"), limit: z.coerce.number().int().min(1).max(100).default(20) });

export const GET = route(STAFF, async (req) => {
  const p = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await searchMembers(p.q, p.status, p.limit)); // { members, matched, counts }
});

// Recorders may ADD a member (e.g. someone new at the Record screen); editing, deactivating and importing stay admin-only.
export const POST = route(STAFF, async (req, staff) => {
  limitOrThrow(staff, "member-create", 30, 60_000);
  const input = memberCreate.parse(await req.json());
  const m = await createMember(input);
  invalidateMemberCache();
  await audit(staff, "member_change", `members/${m.id}`, { op: "create", by: staff.role });
  return NextResponse.json({ member: m }, { status: 201 });
});
