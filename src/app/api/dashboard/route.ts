import { NextResponse } from "next/server";
import { route } from "@/lib/auth/server";
import { getDashboard } from "@/lib/dashboard.server";
import { STAFF } from "@/lib/auth/roles";
export const runtime = "nodejs";
export const maxDuration = 30;
export const GET = route(STAFF, async () => NextResponse.json(await getDashboard()));
