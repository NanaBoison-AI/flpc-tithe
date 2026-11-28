import { NextResponse } from "next/server";
import { route, limitOrThrow } from "@/lib/auth/server";
import { audit } from "@/lib/audit";
import { sendAckForTithe } from "@/lib/sms/send";
import { STAFF } from "@/lib/auth/roles";
export const runtime = "nodejs";
export const maxDuration = 30;

export const POST = route<{ params: Promise<{ id: string }> }>(STAFF, async (_req, staff, ctx) => {
  limitOrThrow(staff, "sms", 30, 60_000);
  const { id } = await ctx.params;
  const out = await sendAckForTithe(id, { sendSkipped: true }); // explicit per-record action, so a skipped record may be sent now
  await audit(staff, "sms_retry", `tithes/${id}`, { status: out.status });
  return NextResponse.json(out);
});
