import { NextResponse } from "next/server";
import { route } from "@/lib/auth/server";
import { STAFF } from "@/lib/auth/roles";
export const runtime = "nodejs";
export const GET = route(STAFF, async (_req, staff) => NextResponse.json({ uid: staff.uid, email: staff.email, role: staff.role }));
