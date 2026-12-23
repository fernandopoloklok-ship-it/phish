import { NextResponse } from "next/server";
import { getAuthFromCookies } from "@/app/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await getAuthFromCookies();
  if (!auth) return NextResponse.json({ ok:false, user: null });
  return NextResponse.json({ ok:true, user: auth });
}
