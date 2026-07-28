// app/api/contratos/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { renderContratoMd } from "@/lib/contratos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ok(req: Request) {
  return req.headers.get("authorization") === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function GET(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin();
  const { data } = await sb
    .from("contratos")
    .select("*, properties(title, commune), propietarios(full_name), crm_contacts(full_name)")
    .order("created_at", { ascending: false });
  return NextResponse.json({ contratos: data ?? [] });
}

export async function POST(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const sb = supabaseAdmin();

  // Render template si viene template_key
  let variables = body.variables ?? {};
  if (body.template_key) {
    const md = renderContratoMd(body.template_key, variables);
    variables.rendered_md = md;
  }

  const { data, error } = await sb
    .from("contratos")
    .insert({
      property_id: body.property_id,
      propietario_id: body.propietario_id,
      arrendatario_contact_id: body.arrendatario_contact_id,
      tipo: body.tipo,
      estado: "borrador",
      monto_uf: body.monto_uf,
      monto_clp: body.monto_clp,
      reajuste: body.reajuste ?? "IPC",
      frecuencia_pago: body.frecuencia_pago ?? "mensual",
      fecha_inicio: body.fecha_inicio,
      fecha_termino: body.fecha_termino,
      duracion_meses: body.duracion_meses,
      garantia_meses: body.garantia_meses ?? 1,
      variables,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ contrato: data });
}
