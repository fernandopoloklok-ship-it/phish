import { NextRequest, NextResponse } from "next/server";
import { DAILY_LIMIT, getClientIp, checkLimit, increment, getDay, buildUsage } from "@/app/lib/rateLimit";

export const dynamic = "force-dynamic";

const BASE = "https://www.kryptonite.wtf/api/v1";

// Maps the UI module id to the upstream endpoint + query param name.
const MODULES: Record<string, { path: string; param: string }> = {
  email: { path: "/email", param: "q" },
  username: { path: "/username", param: "q" },
  password: { path: "/password", param: "q" },
  name: { path: "/name", param: "q" },
  phone: { path: "/phone", param: "number" },
  ip: { path: "/ip", param: "address" },
  domain: { path: "/domain", param: "q" },
  footprint: { path: "/footprint", param: "q" },
  telegram: { path: "/telegram", param: "q" },
  discord: { path: "/discord", param: "q" },
  roblox: { path: "/roblox", param: "username" },
  minecraft: { path: "/minecraft", param: "username" },
};

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const limitCheck = checkLimit(ip);
  if (!limitCheck.allowed) {
    const usage = buildUsage(DAILY_LIMIT, 0, limitCheck.day);
    return NextResponse.json(
      {
        ok: false,
        error: `Daily limit of ${DAILY_LIMIT} lookups reached. Try again tomorrow at 00:00 UTC.`,
        usage,
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(DAILY_LIMIT),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(limitCheck.reset),
        },
      }
    );
  }

  const { searchParams } = new URL(req.url);
  const module = searchParams.get("module") ?? "";
  const q = (searchParams.get("q") ?? "").trim();

  const config = MODULES[module];
  if (!config) {
    return NextResponse.json(
      { ok: false, error: "Unknown lookup type." },
      { status: 400 }
    );
  }
  if (!q) {
    return NextResponse.json(
      { ok: false, error: "Enter a value to look up." },
      { status: 400 }
    );
  }

  const apiKey = process.env.KRYPTONITE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Lookup service is not configured. Set KRYPTONITE_API_KEY in the environment.",
      },
      { status: 503 }
    );
  }

  // count this lookup against the daily quota (increment before upstream call)
  const counted = increment(ip);
  const currentUsed = counted.count;
  const currentRemaining = Math.max(0, DAILY_LIMIT - currentUsed);
  const currentDay = counted.day;

  function withRateLimit(payload: unknown, status: number) {
    const usage = buildUsage(currentUsed, currentRemaining, currentDay);
    const reset = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1, 0, 0, 0) / 1000;
    const body = payload && typeof payload === "object" ? { ...(payload as Record<string, unknown>), usage } : { data: payload, usage };
    return NextResponse.json(body, {
      status,
      headers: {
        "X-RateLimit-Limit": String(DAILY_LIMIT),
        "X-RateLimit-Remaining": String(currentRemaining),
        "X-RateLimit-Reset": String(reset),
      },
    });
  }

  let param = config.param;
  let qClean = q;
  // Discord: robust — mentions, IDs, username#discrim
  if (module === "discord") {
    const raw = q.trim();
    const mention = raw.match(/^<@!?(\d{17,22})>$/);
    if (mention) {
      qClean = mention[1];
      param = "id";
    } else {
      qClean = raw.replace(/^@/, "").trim();
      const inner = qClean.match(/<@!?(\d{17,22})>/);
      if (inner) qClean = inner[1];
      else qClean = qClean.replace(/^</, "").replace(/>$/, "").trim();
      if (/^\d{17,22}$/.test(qClean)) param = "id";
      else param = "q";
    }
  }
  const url = `${BASE}${config.path}?${param}=${encodeURIComponent(qClean)}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
    });
  } catch {
    return withRateLimit({ ok: false, error: "The lookup service could not be reached." }, 502);
  }

  let data: unknown;
  try {
    data = await upstream.json();
  } catch {
    return withRateLimit({ ok: false, error: "The lookup service returned an invalid response." }, 502);
  }

  // Discord: if primary param failed, try alternative param before fallback
  if (!upstream.ok && module === "discord") {
    const altParam = param === "id" ? "q" : "id";
    const altUrl = `${BASE}${config.path}?${altParam}=${encodeURIComponent(qClean)}`;
    try {
      const altRes = await fetch(altUrl, {
        headers: { "X-API-Key": apiKey, Accept: "application/json" },
        cache: "no-store",
      });
      const altData: unknown = await altRes.json().catch(()=>null);
      if (altRes.ok) {
        return withRateLimit(altData, altRes.status);
      }
      // keep altData as current for fallback check
      data = altData;
      upstream = altRes;
    } catch {}
  }

  // Fallback to unified POST /search for panel-only modules (e.g. Discord)
  if (!upstream.ok) {
    const errData = data as { error?: string };
    const isDiscord = module === "discord";
    const shouldFallback =
      isDiscord ||
      upstream.status === 403 ||
      upstream.status === 404 ||
      (upstream.status === 400 && /unknown module/i.test(errData?.error ?? ""));
    if (shouldFallback) {
      try {
        const fallback = await fetch(`${BASE}/search`, {
          method: "POST",
          headers: {
            "X-API-Key": apiKey,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ module, q: qClean }),
          cache: "no-store",
        });
        const fallbackData: unknown = await fallback.json().catch(()=>({ ok:false, error:"Invalid fallback response"}));
        return withRateLimit(fallbackData, fallback.status);
      } catch {
        // fall through to original error
      }
    }
    return withRateLimit(data, upstream.status);
  }

  return withRateLimit(data, upstream.status);
}