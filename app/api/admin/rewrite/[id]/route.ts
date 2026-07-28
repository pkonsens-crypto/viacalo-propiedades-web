// app/api/admin/rewrite/[id]/route.ts — Reescribe la descripción de una propiedad con OpenAI
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { rewriteBoutiqueDescription } from "@/lib/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function checkAuth(req: Request): boolean {
  const secret = process.env.SYNC_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Falta id" }, { status: 400 });

  const sb = supabaseAdmin();

  const { data: prop, error: errFetch } = await sb
    .from("properties_public")
    .select("id, slug, title, commune, property_type, operation, bedrooms, bathrooms_full, total_area, description_original")
    .eq("id", id)
    .maybeSingle();

  if (errFetch) return NextResponse.json({ error: errFetch.message }, { status: 500 });
  if (!prop) return NextResponse.json({ error: "Propiedad no encontrada" }, { status: 404 });
  if (!prop.description_original) {
    return NextResponse.json({ error: "No hay descripción original para reescribir" }, { status: 400 });
  }

  let rewritten: string;
  try {
    rewritten = await rewriteBoutiqueDescription({
      title: prop.title,
      commune: prop.commune,
      property_type: prop.property_type,
      operation: prop.operation,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms_full,
      total_area: prop.total_area,
      original: prop.description_original,
    });
  } catch (e: any) {
    return NextResponse.json({ error: `OpenAI: ${e.message}` }, { status: 500 });
  }

  if (!rewritten) {
    return NextResponse.json({ error: "OpenAI no devolvió texto" }, { status: 500 });
  }

  const { error: errUpdate } = await sb
    .from("properties_public")
    .update({ description_ai: rewritten })
    .eq("id", id);

  if (errUpdate) return NextResponse.json({ error: errUpdate.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    id,
    slug: prop.slug,
    description_ai: rewritten,
    chars: rewritten.length,
  });
}
