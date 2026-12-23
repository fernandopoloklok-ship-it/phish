import { NextRequest, NextResponse } from "next/server";
import { createUser } from "@/app/lib/users";
import { signToken, setAuthCookie } from "@/app/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(()=>({}));
  if (!email || !password || typeof email !== "string" || typeof password !== "string")
    return NextResponse.json({ ok:false, error:"Email and password required" }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ ok:false, error:"Invalid email" }, { status:400 });
  if (password.length < 6) return NextResponse.json({ ok:false, error:"Password must be at least 6 characters" }, { status:400 });
  try {
    const user = await createUser(email, password);
    const token = await signToken({ id: user.id, email: user.email });
    await setAuthCookie(token);
    return NextResponse.json({ ok:true, user: { id: user.id, email: user.email } });
  } catch (e: any) {
    return NextResponse.json({ ok:false, error: e.message || "Signup failed" }, { status: 400 });
  }
}
