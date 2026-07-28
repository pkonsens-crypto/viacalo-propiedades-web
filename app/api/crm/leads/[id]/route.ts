// app/api/crm/leads/[id]/route.ts — PATCH mover de stage, cerrar, etc.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { findMatchesForLead } from "@/lib/crm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const sb = supabaseAdmin();
  const { data: lead, error } = await sb
    .from("crm_leads")
    .select("*, crm_contacts(*)")
    .eq("id", id)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 404 });

  const { data: activities } = await sb
    .from("crm_activities")
    .select("*")
    .eq("lead_id", id)
    .order("created_at", { ascending: false });

  const { data: tasks } = await sb.from("crm_tasks").select("*").eq("lead_id", id).order("due_at");

  const matches = await findMatchesForLead(id, 8);

  return NextResponse.json({ lead, activities: activities ?? [], tasks: tasks ?? [], matches });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = await req.json();
  const sb = supabaseAdmin();

  const patch: any = { last_activity_at: new Date().toISOString() };
  for (const k of [
    "stage",
    "priority",
    "operation",
    "budget_min_uf",
    "budget_max_uf",
    "preferred_communes",
    "preferred_types",
    "min_bedrooms",
    "free_text_wants",
    "won_property_id",
    "lost_reason",
  ]) {
    if (k in body) patch[k] = body[k];
  }

  const { data, error } = await sb.from("crm_leads").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Registrar cambio de stage como actividad
  if (body.stage) {
    await sb.from("crm_activities").insert({
      lead_id: id,
      kind: "stage_change",
      body: `Movido a: ${body.stage}`,
      metadata: { new_stage: body.stage },
    });
  }

  return NextResponse.json({ lead: data });
}
