// app/api/crm/leads/route.ts — CRUD leads del CRM
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin();
  const { searchParams } = new URL(req.url);
  const stage = searchParams.get("stage");

  let q = sb.from("crm_leads").select("*, crm_contacts(*)").order("last_activity_at", { ascending: false }).limit(500);
  if (stage) q = q.eq("stage", stage);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ leads: data ?? [] });
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const sb = supabaseAdmin();

  // Crea contact primero si viene con datos
  let contactId: string | undefined = body.contact_id;
  if (!contactId) {
    const { data, error } = await sb
      .from("crm_contacts")
      .insert({
        full_name: body.full_name ?? "Sin nombre",
        email: body.email ?? null,
        phone: body.phone ?? null,
        role: body.role ?? null,
        source: body.source ?? "manual",
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    contactId = data!.id;
  }

  const { data, error } = await sb
    .from("crm_leads")
    .insert({
      contact_id: contactId,
      stage: body.stage ?? "nuevo",
      priority: body.priority ?? "media",
      source: body.source ?? "manual",
      operation: body.operation,
      budget_min_uf: body.budget_min_uf,
      budget_max_uf: body.budget_max_uf,
      preferred_communes: body.preferred_communes ?? [],
      preferred_types: body.preferred_types ?? [],
      min_bedrooms: body.min_bedrooms,
      free_text_wants: body.free_text_wants,
    })
    .select("*, crm_contacts(*)")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ lead: data });
}
