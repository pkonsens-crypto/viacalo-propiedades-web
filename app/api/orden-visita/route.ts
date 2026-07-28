// app/api/orden-visita/route.ts — Crear + enviar Orden de Visita
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase";
import { findMatchingProperties, renderOrdenVisitaEmail } from "@/lib/ordenVisita";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function checkAuth(req: Request): boolean {
  const secret = process.env.SYNC_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

type Body = {
  client: { name: string; email?: string; phone?: string; id?: string };
  filters: {
    operation?: "sale" | "rent" | null;
    property_type?: string | null;
    commune?: string | null;
    min_price_uf?: number | null;
    max_price_uf?: number | null;
    min_bedrooms?: number | null;
    max_bedrooms?: number | null;
    min_area?: number | null;
    max_area?: number | null;
  };
  selected_slugs?: string[]; // si el usuario ya eligió cuáles enviar
  agent_note?: string;
  send_email?: boolean;
};

export async function POST(req: Request) {
  if (!checkAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!body.client?.name) return NextResponse.json({ error: "Falta nombre del cliente" }, { status: 400 });

  const sb = supabaseAdmin();

  // 1. Buscar propiedades matcheadas
  let matches = await findMatchingProperties(body.filters || {});

  // 2. Si el usuario ya seleccionó cuáles, filtramos
  if (Array.isArray(body.selected_slugs) && body.selected_slugs.length > 0) {
    matches = matches.filter((p) => body.selected_slugs!.includes(p.slug));
  }

  // 3. Upsert cliente
  let clientId = body.client.id;
  if (!clientId) {
    const { data: existing } = body.client.email
      ? await sb.from("clientes").select("id").eq("email", body.client.email).maybeSingle()
      : { data: null };
    if (existing) {
      clientId = existing.id;
    } else {
      const { data: created } = await sb
        .from("clientes")
        .insert({ name: body.client.name, email: body.client.email || null, phone: body.client.phone || null, source: "orden_visita" })
        .select("id")
        .single();
      clientId = created?.id;
    }
  }

  // 4. Crear orden
  const { data: order, error: orderErr } = await sb
    .from("ordenes_visita")
    .insert({
      client_id: clientId || null,
      client_name: body.client.name,
      client_email: body.client.email || null,
      client_phone: body.client.phone || null,
      filters: body.filters || {},
      properties: matches.map((p) => ({ slug: p.slug, title: p.title })),
      agent_note: body.agent_note || null,
      status: "created",
    })
    .select("id, created_at")
    .single();

  if (orderErr) return NextResponse.json({ error: orderErr.message }, { status: 500 });

  // 5. Enviar email si corresponde
  let emailResult: any = null;
  if (body.send_email && body.client.email && matches.length > 0) {
    const { subject, html, text } = renderOrdenVisitaEmail({
      client_name: body.client.name,
      properties: matches,
      agent_note: body.agent_note,
      order_id: (order?.id || "").slice(0, 8),
    });
    try {
      const resend = new Resend(process.env.RESEND_API_KEY!);
      emailResult = await resend.emails.send({
        from: `Vía Caló <${process.env.RESEND_FROM || "hola@viacalopropiedades.cl"}>`,
        to: [body.client.email],
        replyTo: process.env.RESEND_TO_OWNER || "caterina@viacalopropiedades.cl",
        subject,
        html,
        text,
      });
      await sb.from("ordenes_visita").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", order.id);
    } catch (e: any) {
      emailResult = { error: e.message };
    }
  }

  return NextResponse.json({
    ok: true,
    order_id: order?.id,
    matched: matches.length,
    properties: matches,
    email: emailResult,
  });
}
