import { NextRequest, NextResponse } from "next/server";
import { verifyUser } from "@/app/lib/users";
import { signToken, setAuthCookie } from "@/app/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(()=>({}));
  if (!email || !password) return NextResponse.json({ ok:false, error:"Email and password required" }, { status:400 });
  const user = await verifyUser(email, password);
  if (!user) return NextResponse.json({ ok:false, error:"Invalid email or password" }, { status:401 });
  const token = await signToken({ id: user.id, email: user.email });
  await setAuthCookie(token);
  return NextResponse.json({ ok:true, user: { id: user.id, email: user.email } });
}
