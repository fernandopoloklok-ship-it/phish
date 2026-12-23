import bcrypt from "bcryptjs";

export type User = { id: string; email: string; passwordHash: string; createdAt: string };

function getStore(): Map<string, User> {
  const g = globalThis as unknown as { __AG_USERS__?: Map<string, User> };
  if (!g.__AG_USERS__) g.__AG_USERS__ = new Map();
  return g.__AG_USERS__;
}

export function findUser(email: string): User | undefined {
  return getStore().get(email.toLowerCase().trim());
}
export function listCount(): number { return getStore().size; }

export async function createUser(email: string, password: string): Promise<User> {
  const store = getStore();
  const key = email.toLowerCase().trim();
  if (store.has(key)) throw new Error("Email already registered");
  const hash = await bcrypt.hash(password, 10);
  const user: User = { id: `u_${Date.now()}_${Math.random().toString(36).slice(2,7)}`, email: key, passwordHash: hash, createdAt: new Date().toISOString() };
  store.set(key, user);
  return user;
}
export async function verifyUser(email: string, password: string): Promise<User | null> {
  const user = findUser(email);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? user : null;
}
