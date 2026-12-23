import { NextRequest, NextResponse } from "next/server";
import { DAILY_LIMIT, getClientIp, getUsage } from "@/app/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const apiKey = process.env.KRYPTONITE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ ok: false, configured: false });
  }

  const ip = getClientIp(req);
  const { used, remaining, day } = getUsage(ip);
  const usage = { plan: "archiveget", limit: DAILY_LIMIT, used, remaining, day };

  try {
    const res = await fetch("https://www.kryptonite.wtf/api/v1/me", {
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      cache: "no-store",
    });
    const data = await res.json();
    // override upstream quota with our 60/day limit
    return NextResponse.json({ ...data, configured: true, usage });
  } catch {
    return NextResponse.json({ ok: true, configured: true, usage });
  }
}
