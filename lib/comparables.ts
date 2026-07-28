// lib/comparables.ts — Búsqueda de propiedades comparables para tasación
import { supabaseAdmin } from "@/lib/supabase";

export type TasacionInput = {
  commune: string;
  property_type: string; // "apartment" | "house" | etc
  total_area: number;
  bedrooms: number;
  bathrooms: number;
};

export type Comparable = {
  id: string;
  title: string;
  commune: string;
  total_area: number;
  bedrooms: number;
  bathrooms_full: number;
  price_uf: number;
  price_per_m2: number;
  slug: string;
};

export type AppraisalResult = {
  estimated_min_uf: number;
  estimated_max_uf: number;
  median_uf: number;
  median_per_m2: number;
  comparables: Comparable[];
  comparables_count: number;
};

/**
 * Devuelve hasta 8 propiedades comparables en la misma comuna,
 * mismo tipo, con superficie y dormitorios similares.
 */
export async function findComparables(input: TasacionInput): Promise<Comparable[]> {
  // Tolerancias: ±25% de superficie, ±1 dormitorio
  const areaMin = input.total_area * 0.75;
  const areaMax = input.total_area * 1.25;
  const bedMin = Math.max(0, input.bedrooms - 1);
  const bedMax = input.bedrooms + 1;

  const sb = supabaseAdmin();
  const { data } = await sb
    .from("properties_public")
    .select("id, slug, title, commune, total_area, bedrooms, bathrooms_full, price_uf")
    .eq("commune", input.commune)
    .eq("property_type", input.property_type)
    .eq("operation", "sale")
    .gte("total_area", areaMin)
    .lte("total_area", areaMax)
    .gte("bedrooms", bedMin)
    .lte("bedrooms", bedMax)
    .not("price_uf", "is", null)
    .not("total_area", "is", null)
    .limit(20);

  if (!data || data.length === 0) {
    // Fallback: aflojar criterios — solo comuna + tipo + precio_uf no nulo
    const { data: fallback } = await sb
      .from("properties_public")
      .select("id, slug, title, commune, total_area, bedrooms, bathrooms_full, price_uf")
      .eq("commune", input.commune)
      .eq("property_type", input.property_type)
      .eq("operation", "sale")
      .not("price_uf", "is", null)
      .not("total_area", "is", null)
      .limit(10);

    if (!fallback) return [];
    return mapComparables(fallback as any);
  }

  return mapComparables(data as any);
}

function mapComparables(rows: any[]): Comparable[] {
  return rows
    .filter((r) => r.price_uf && r.total_area > 0)
    .map((r) => ({
      id: r.id,
      title: r.title,
      commune: r.commune,
      total_area: Number(r.total_area),
      bedrooms: Number(r.bedrooms ?? 0),
      bathrooms_full: Number(r.bathrooms_full ?? 0),
      price_uf: Number(r.price_uf),
      price_per_m2: Number(r.price_uf) / Number(r.total_area),
      slug: r.slug,
    }))
    .sort((a, b) => a.price_per_m2 - b.price_per_m2)
    .slice(0, 8);
}

/**
 * Cálculo del rango estimado usando UF/m² de comparables.
 * Aplica un percentil 25-75 sobre los UF/m² y multiplica por la superficie de la propiedad evaluada.
 */
export function computeAppraisal(input: TasacionInput, comps: Comparable[]): AppraisalResult {
  if (comps.length === 0) {
    return {
      estimated_min_uf: 0,
      estimated_max_uf: 0,
      median_uf: 0,
      median_per_m2: 0,
      comparables: [],
      comparables_count: 0,
    };
  }

  const pricesPerM2 = comps.map((c) => c.price_per_m2).sort((a, b) => a - b);
  const n = pricesPerM2.length;

  const p25 = pricesPerM2[Math.floor(n * 0.25)] ?? pricesPerM2[0];
  const p50 = pricesPerM2[Math.floor(n * 0.5)] ?? pricesPerM2[0];
  const p75 = pricesPerM2[Math.floor(n * 0.75)] ?? pricesPerM2[n - 1];

  // Ajuste por baños (cada baño adicional vs mediana = +2% al m²)
  const medianBaths = median(comps.map((c) => c.bathrooms_full));
  const bathAdj = 1 + (input.bathrooms - medianBaths) * 0.02;

  const minUf = p25 * input.total_area * Math.max(0.9, bathAdj);
  const maxUf = p75 * input.total_area * Math.min(1.1, bathAdj);

  return {
    estimated_min_uf: Math.round(minUf),
    estimated_max_uf: Math.round(maxUf),
    median_uf: Math.round(p50 * input.total_area * bathAdj),
    median_per_m2: Number(p50.toFixed(2)),
    comparables: comps,
    comparables_count: comps.length,
  };
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
