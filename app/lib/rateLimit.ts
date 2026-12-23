export const DAILY_LIMIT = 60;

type Entry = { count: number; day: string };

function getStore(): Map<string, Entry> {
  const g = globalThis as unknown as { __ARCHIVEGET_RL__?: Map<string, Entry> };
  if (!g.__ARCHIVEGET_RL__) g.__ARCHIVEGET_RL__ = new Map();
  return g.__ARCHIVEGET_RL__;
}

export function getDay(): string {
  return new Date().toISOString().slice(0, 10); // UTC YYYY-MM-DD
}

export function getClientIp(req: Request): string {
  const h = req.headers;
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return (
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    h.get("x-vercel-forwarded-for") ||
    "127.0.0.1"
  );
}

export function getUsage(ip: string) {
  const store = getStore();
  const day = getDay();
  const entry = store.get(ip);
  if (!entry || entry.day !== day) return { used: 0, day, remaining: DAILY_LIMIT };
  return { used: entry.count, day, remaining: Math.max(0, DAILY_LIMIT - entry.count) };
}

export function checkLimit(ip: string): { allowed: boolean; used: number; remaining: number; day: string; reset: number } {
  const store = getStore();
  const day = getDay();
  let entry = store.get(ip);
  if (!entry || entry.day !== day) {
    entry = { count: 0, day };
    store.set(ip, entry);
  }
  const used = entry.count;
  const remaining = Math.max(0, DAILY_LIMIT - used);
  const allowed = used < DAILY_LIMIT;
  // reset at next UTC midnight
  const now = new Date();
  const reset = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0) / 1000;
  return { allowed, used, remaining, day, reset };
}

export function increment(ip: string) {
  const store = getStore();
  const day = getDay();
  let entry = store.get(ip);
  if (!entry || entry.day !== day) {
    entry = { count: 1, day };
  } else {
    entry.count += 1;
  }
  store.set(ip, entry);
  return entry;
}

export function buildUsage(used: number, remaining: number, day: string) {
  return {
    plan: "archiveget",
    limit: DAILY_LIMIT,
    used,
    remaining,
    day,
  };
}
