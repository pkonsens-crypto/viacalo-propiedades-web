// app/api/cobros/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { generarCobrosMensuales, generarLiquidaciones } from "@/lib/cobros";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ok(req: Request) {
  return req.headers.get("authorization") === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function GET(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin();
  const { data } = await sb
    .from("cobros")
    .select("*, contratos(properties(title, commune), propietarios(full_name), crm_contacts(full_name))")
    .order("periodo", { ascending: false })
    .limit(200);
  return NextResponse.json({ cobros: data ?? [] });
}

export async function POST(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  // Modo "generar": genera cobros del mes
  if (body.action === "generar_mensuales") {
    const periodo = body.periodo || new Date().toISOString().slice(0, 8) + "01";
    const r = await generarCobrosMensuales(periodo);
    return NextResponse.json({ ok: true, ...r });
  }
  if (body.action === "generar_liquidaciones") {
    const periodo = body.periodo || new Date().toISOString().slice(0, 8) + "01";
    const r = await generarLiquidaciones(periodo);
    return NextResponse.json({ ok: true, ...r });
  }
  // Modo alta manual
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("cobros").insert(body).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ cobro: data });
}

export async function PATCH(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("cobros").update(body.patch).eq("id", body.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ cobro: data });
}
