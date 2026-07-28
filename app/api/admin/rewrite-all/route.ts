// app/api/admin/rewrite-all/route.ts — Reescribe TODAS las descripciones que aún no tienen versión IA
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { rewriteBoutiqueDescription } from "@/lib/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 min para batch (Vercel Pro+; Hobby limita a 60s)

function checkAuth(req: Request): boolean {
  const secret = process.env.SYNC_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1"; // si force=1, reescribe incluso las que ya tienen description_ai
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10), 50);

  const sb = supabaseAdmin();

  let query = sb
    .from("properties_public")
    .select("id, slug, title, commune, property_type, operation, bedrooms, bathrooms_full, total_area, description_original")
    .not("description_original", "is", null);

  if (!force) {
    query = query.is("description_ai", null);
  }

  const { data: props, error } = await query.limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!props || props.length === 0) {
    return NextResponse.json({ ok: true, processed: 0, message: "No hay propiedades para reescribir" });
  }

  const results: Array<{ id: string; slug: string; ok: boolean; error?: string; chars?: number }> = [];

  for (const prop of props) {
    try {
      const rewritten = await rewriteBoutiqueDescription({
        title: prop.title,
        commune: prop.commune,
        property_type: prop.property_type,
        operation: prop.operation,
        bedrooms: prop.bedrooms,
        bathrooms: prop.bathrooms_full,
        total_area: prop.total_area,
        original: prop.description_original!,
      });

      if (!rewritten) {
        results.push({ id: prop.id, slug: prop.slug, ok: false, error: "Sin respuesta" });
        continue;
      }

      const { error: updErr } = await sb
        .from("properties_public")
        .update({ description_ai: rewritten })
        .eq("id", prop.id);

      if (updErr) {
        results.push({ id: prop.id, slug: prop.slug, ok: false, error: updErr.message });
      } else {
        results.push({ id: prop.id, slug: prop.slug, ok: true, chars: rewritten.length });
      }
    } catch (e: any) {
      results.push({ id: prop.id, slug: prop.slug, ok: false, error: e.message });
    }

    // Pequeña pausa para no saturar la API
    await new Promise((r) => setTimeout(r, 200));
  }

  const okCount = results.filter((r) => r.ok).length;

  return NextResponse.json({
    ok: true,
    processed: results.length,
    successful: okCount,
    failed: results.length - okCount,
    results,
  });
}
