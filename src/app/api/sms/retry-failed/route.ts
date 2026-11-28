import { NextResponse } from "next/server";
import { route, limitOrThrow } from "@/lib/auth/server";
import { audit } from "@/lib/audit";
import { retryAllFailed } from "@/lib/sms/send";
import { STAFF } from "@/lib/auth/roles";
export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = route(STAFF, async (_req, staff) => {
  limitOrThrow(staff, "sms-retry-all", 5, 60_000);
  const out = await retryAllFailed(100);
  await audit(staff, "sms_retry", "tithes", out);
  return NextResponse.json(out);
});
