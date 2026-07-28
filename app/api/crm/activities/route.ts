// app/api/crm/activities/route.ts — Añadir nota/llamada/whatsapp a un lead
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  return req.headers.get("authorization") === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const sb = supabaseAdmin();

  const { data, error } = await sb
    .from("crm_activities")
    .insert({
      lead_id: body.lead_id,
      contact_id: body.contact_id,
      kind: body.kind ?? "note",
      body: body.body,
      metadata: body.metadata ?? {},
      created_by: body.created_by ?? "caterina",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.lead_id) {
    await sb.from("crm_leads").update({ last_activity_at: new Date().toISOString() }).eq("id", body.lead_id);
  }

  return NextResponse.json({ activity: data });
}
