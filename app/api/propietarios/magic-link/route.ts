// app/api/propietarios/magic-link/route.ts — envía magic link al propietario
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import crypto from "crypto";
import { Resend } from "resend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "email requerido" }, { status: 400 });

  const sb = supabaseAdmin();
  const { data: prop } = await sb.from("propietarios").select("*").eq("email", email).maybeSingle();

  // Respondemos 200 siempre para no leakear si existe o no
  if (!prop) {
    return NextResponse.json({ ok: true, message: "Si el email está registrado, recibirás un link" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 min

  await sb.from("propietarios").update({ magic_token: token, magic_token_expires_at: expires }).eq("id", prop.id);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://viacalo-propiedades-web.vercel.app";
  const link = `${baseUrl}/portal-propietario/verify?token=${token}`;

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: process.env.RESEND_FROM || "hola@viacalopropiedades.cl",
        to: email,
        subject: "Tu acceso al portal Vía Caló",
        html: `<p>Hola ${prop.full_name},</p><p>Ingresá a tu portal con este link (válido 30 min):</p><p><a href="${link}">${link}</a></p><p>Vía Caló Propiedades</p>`,
      });
    } catch (e: any) {
      console.error("Resend fail:", e.message);
    }
  }

  return NextResponse.json({ ok: true, message: "Link enviado", link: process.env.NODE_ENV === "development" ? link : undefined });
}
