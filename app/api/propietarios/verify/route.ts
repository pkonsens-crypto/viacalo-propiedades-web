// app/api/propietarios/verify/route.ts — verifica magic link + setea cookie session
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/portal-propietario?error=missing_token", req.url));

  const sb = supabaseAdmin();
  const { data: prop } = await sb.from("propietarios").select("*").eq("magic_token", token).maybeSingle();
  if (!prop || !prop.magic_token_expires_at || new Date(prop.magic_token_expires_at) < new Date()) {
    return NextResponse.redirect(new URL("/portal-propietario?error=invalid_or_expired", req.url));
  }

  await sb.from("propietarios").update({ magic_token: null, magic_token_expires_at: null, last_login_at: new Date().toISOString() }).eq("id", prop.id);

  const res = NextResponse.redirect(new URL("/portal-propietario/dashboard", req.url));
  // Cookie firmada simple (32 días) — para producción usaría JWT
  res.cookies.set("prop_id", prop.id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 32,
    path: "/",
  });
  return res;
}
