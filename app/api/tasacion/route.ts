// app/api/tasacion/route.ts — Tasación Express: cálculo de comparables + narrativa IA + guarda lead
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { findComparables, computeAppraisal } from "@/lib/comparables";
import { generateAppraisalNarrative } from "@/lib/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Body = {
  email?: string;
  phone?: string;
  address: string;
  commune: string;
  property_type: string;
  total_area: number;
  useful_area?: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  year_built?: number;
  has_garden?: boolean;
  has_quincho?: boolean;
  has_pool?: boolean;
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  // Validación
  if (!body.address || !body.commune || !body.total_area || body.total_area < 10) {
    return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
  }

  // 1. Buscar comparables
  const comps = await findComparables({
    commune: body.commune,
    property_type: body.property_type,
    total_area: body.total_area,
    bedrooms: body.bedrooms,
    bathrooms: body.bathrooms,
  });

  // 2. Calcular rango
  const appraisal = computeAppraisal(
    {
      commune: body.commune,
      property_type: body.property_type,
      total_area: body.total_area,
      bedrooms: body.bedrooms,
      bathrooms: body.bathrooms,
    },
    comps,
  );

  if (appraisal.comparables_count === 0) {
    return NextResponse.json({
      ok: false,
      error: "No encontramos comparables suficientes para esta propiedad. Te invitamos a contactarnos por WhatsApp para una tasación personalizada.",
      whatsapp: "https://wa.me/56961564098?text=Hola%2C%20quiero%20una%20tasaci%C3%B3n%20personalizada",
    });
  }

  // Ajuste por amenities (boost al rango si tiene piscina/quincho/jardín)
  const amenityBoost =
    1 +
    (body.has_pool ? 0.05 : 0) +
    (body.has_quincho ? 0.02 : 0) +
    (body.has_garden ? 0.03 : 0);
  appraisal.estimated_min_uf = Math.round(appraisal.estimated_min_uf * Math.min(amenityBoost, 1.05));
  appraisal.estimated_max_uf = Math.round(appraisal.estimated_max_uf * Math.min(amenityBoost, 1.12));

  // 3. Generar narrativa IA
  let narrative = "";
  try {
    narrative = await generateAppraisalNarrative({
      address: body.address,
      commune: body.commune,
      property_type: body.property_type === "apartment" ? "Departamento" : body.property_type === "house" ? "Casa" : body.property_type,
      total_area: body.total_area,
      useful_area: body.useful_area,
      bedrooms: body.bedrooms,
      bathrooms: body.bathrooms,
      parking: body.parking,
      year_built: body.year_built,
      has_garden: body.has_garden,
      has_quincho: body.has_quincho,
      has_pool: body.has_pool,
      estimated_min_uf: appraisal.estimated_min_uf,
      estimated_max_uf: appraisal.estimated_max_uf,
      comparables: appraisal.comparables.map((c) => ({
        title: c.title,
        commune: c.commune,
        total_area: c.total_area,
        bedrooms: c.bedrooms,
        price_uf: c.price_uf,
        price_per_m2: c.price_per_m2,
      })),
    });
  } catch (e: any) {
    console.error("OpenAI tasación falló:", e.message);
    narrative = `Estimación basada en ${appraisal.comparables_count} comparables activos en ${body.commune}. UF/m² mediana: ${appraisal.median_per_m2}. Esta es una estimación preliminar. Contáctanos para refinar el análisis con visita en persona.`;
  }

  // 4. Guardar lead (no falla si no hay email — guardamos igual para tracking)
  try {
    const sb = supabaseAdmin();
    await sb.from("tasacion_leads").insert({
      email: body.email || null,
      phone: body.phone || null,
      address: body.address,
      commune: body.commune,
      property_type: body.property_type,
      total_area: body.total_area,
      useful_area: body.useful_area ?? null,
      bedrooms: body.bedrooms,
      bathrooms: body.bathrooms,
      parking: body.parking,
      year_built: body.year_built || null,
      has_garden: body.has_garden ?? null,
      has_quincho: body.has_quincho ?? null,
      has_pool: body.has_pool ?? null,
      estimated_min_uf: appraisal.estimated_min_uf,
      estimated_max_uf: appraisal.estimated_max_uf,
      comparables_count: appraisal.comparables_count,
      ai_narrative: narrative,
    });
  } catch (e: any) {
    console.error("No se pudo guardar tasacion_lead:", e.message);
  }

  // 5. También crear/actualizar lead en CRM (para que Caterina lo vea en el kanban)
  try {
    const { upsertLeadFromInteraction } = await import("@/lib/crm");
    await upsertLeadFromInteraction({
      email: body.email,
      phone: body.phone,
      source: "tasacion_express",
      operation: "sale",
      budget_max_uf: appraisal.estimated_max_uf,
      budget_min_uf: appraisal.estimated_min_uf,
      preferred_communes: [body.commune],
      preferred_types: [body.property_type],
      min_bedrooms: body.bedrooms,
      free_text_wants: `Tasación de ${body.address}, ${body.commune}. ${body.property_type}, ${body.total_area}m², ${body.bedrooms}D${body.bathrooms}B.`,
      activity_body: `Tasación Express: rango UF ${appraisal.estimated_min_uf}-${appraisal.estimated_max_uf} basado en ${appraisal.comparables_count} comparables.`,
    });
  } catch (e: any) {
    console.error("No se pudo crear lead CRM:", e.message);
  }

  return NextResponse.json({
    ok: true,
    estimated_min_uf: appraisal.estimated_min_uf,
    estimated_max_uf: appraisal.estimated_max_uf,
    median_uf: appraisal.median_uf,
    median_per_m2: appraisal.median_per_m2,
    comparables_count: appraisal.comparables_count,
    comparables: appraisal.comparables.map((c) => ({
      title: c.title.length > 60 ? c.title.slice(0, 57) + "..." : c.title,
      commune: c.commune,
      total_area: c.total_area,
      bedrooms: c.bedrooms,
      price_uf: c.price_uf,
      price_per_m2: Number(c.price_per_m2.toFixed(1)),
      slug: c.slug,
    })),
    narrative,
  });
}
