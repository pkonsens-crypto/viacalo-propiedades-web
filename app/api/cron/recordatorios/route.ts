// app/api/cron/recordatorios/route.ts — cron diario que envía recordatorios
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { Resend } from "resend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ok(req: Request) {
  const auth = req.headers.get("authorization");
  const cron = req.headers.get("x-vercel-cron");
  return auth === `Bearer ${process.env.CRON_SECRET}` || auth === `Bearer ${process.env.SYNC_SECRET}` || !!cron;
}

export async function GET(req: Request) {
  return runReminders(req);
}
export async function POST(req: Request) {
  return runReminders(req);
}

async function runReminders(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin();
  const today = new Date().toISOString().slice(0, 10);

  // 1) Contratos que vencen en 60 días → generar recordatorio si no existe
  const in60 = new Date();
  in60.setDate(in60.getDate() + 60);
  const in60str = in60.toISOString().slice(0, 10);

  const { data: contratosVencen } = await sb
    .from("contratos")
    .select("id, property_id, fecha_termino, tipo")
    .eq("estado", "activo")
    .lte("fecha_termino", in60str)
    .gte("fecha_termino", today);

  for (const c of contratosVencen ?? []) {
    const { data: existing } = await sb
      .from("recordatorios")
      .select("id")
      .eq("contrato_id", c.id)
      .eq("tipo", "renovacion_contrato")
      .maybeSingle();
    if (existing) continue;
    await sb.from("recordatorios").insert({
      tipo: "renovacion_contrato",
      contrato_id: c.id,
      property_id: c.property_id,
      titulo: `Renovación contrato ${c.tipo} vence ${c.fecha_termino}`,
      cuerpo: `El contrato ${c.id.slice(0, 8)} vence el ${c.fecha_termino}. Confirmar con arrendatario si renueva.`,
      fecha_recordar: today,
    });
  }

  // 2) Cobros vencidos → marcar y notificar
  const { data: cobrosVencidos } = await sb
    .from("cobros")
    .select("id, contrato_id, fecha_vencimiento")
    .eq("estado", "pendiente")
    .lt("fecha_vencimiento", today);
  for (const c of cobrosVencidos ?? []) {
    await sb.from("cobros").update({ estado: "vencido" }).eq("id", c.id);
  }

  // 3) Enviar recordatorios pendientes por email a Caterina
  const { data: pendientes } = await sb
    .from("recordatorios")
    .select("*")
    .eq("enviado", false)
    .lte("fecha_recordar", today);

  const to = process.env.RESEND_TO_OWNER || "caterina@viacalopropiedades.cl";
  const from = process.env.RESEND_FROM || "hola@viacalopropiedades.cl";

  if (pendientes?.length && process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const html = `<h2>Recordatorios del día</h2>` +
      pendientes.map((r) => `<div style="border-left:3px solid #dc2626;padding-left:10px;margin:10px 0"><strong>${r.titulo}</strong><br/>${r.cuerpo ?? ""}</div>`).join("");
    try {
      await resend.emails.send({
        from,
        to,
        subject: `Vía Caló · ${pendientes.length} recordatorios`,
        html,
      });
      for (const r of pendientes) {
        await sb.from("recordatorios").update({ enviado: true, fecha_enviado: new Date().toISOString() }).eq("id", r.id);
      }
    } catch (e: any) {
      console.error("Resend fail:", e.message);
    }
  }

  return NextResponse.json({
    ok: true,
    contratos_vencen: contratosVencen?.length ?? 0,
    cobros_vencidos: cobrosVencidos?.length ?? 0,
    recordatorios_enviados: pendientes?.length ?? 0,
  });
}
