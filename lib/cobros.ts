// lib/cobros.ts — cobros mensuales + liquidaciones
import { supabaseAdmin } from "./supabase";

/**
 * Genera cobros mensuales para todos los contratos activos del periodo dado.
 * Idempotente: si ya existe cobro para (contrato, periodo, concepto=arriendo) no crea otro.
 */
export async function generarCobrosMensuales(periodo: string) {
  const sb = supabaseAdmin();
  const { data: contratos } = await sb.from("contratos").select("*").eq("estado", "activo");

  let created = 0;
  let skipped = 0;
  for (const c of contratos ?? []) {
    const { data: existing } = await sb
      .from("cobros")
      .select("id")
      .eq("contrato_id", c.id)
      .eq("periodo", periodo)
      .eq("concepto", "arriendo")
      .maybeSingle();
    if (existing) {
      skipped++;
      continue;
    }
    const due = new Date(periodo);
    due.setDate(5);
    await sb.from("cobros").insert({
      contrato_id: c.id,
      periodo,
      concepto: "arriendo",
      monto_clp: c.monto_clp,
      monto_uf: c.monto_uf,
      fecha_vencimiento: due.toISOString().slice(0, 10),
      estado: "pendiente",
    });
    created++;
  }
  return { created, skipped, total_contratos: contratos?.length ?? 0 };
}

/**
 * Genera liquidaciones para propietarios del periodo dado
 * (calcula neto = arriendo - comisión - gastos)
 */
export async function generarLiquidaciones(periodo: string) {
  const sb = supabaseAdmin();
  const { data: cobrosPagados } = await sb
    .from("cobros")
    .select("*, contratos(property_id, propietario_id)")
    .eq("periodo", periodo)
    .eq("estado", "pagado");

  const byPropietario: Record<string, any[]> = {};
  for (const c of cobrosPagados ?? []) {
    const propietarioId = (c.contratos as any)?.propietario_id;
    if (!propietarioId) continue;
    if (!byPropietario[propietarioId]) byPropietario[propietarioId] = [];
    byPropietario[propietarioId].push(c);
  }

  let created = 0;
  for (const [propietarioId, cobros] of Object.entries(byPropietario)) {
    const { data: prop } = await sb.from("propietarios").select("commission_pct").eq("id", propietarioId).single();
    const commissionPct = prop?.commission_pct ?? 8;

    const bruto = cobros.reduce((a, c) => a + (c.monto_clp ?? 0), 0);
    const comision = Math.round(bruto * (commissionPct / 100));
    const gastos = 0; // TODO: sumar gastos operativos
    const neto = bruto - comision - gastos;

    const propertyId = (cobros[0].contratos as any)?.property_id;
    const { data: existing } = await sb
      .from("liquidaciones")
      .select("id")
      .eq("propietario_id", propietarioId)
      .eq("periodo", periodo)
      .maybeSingle();
    if (existing) continue;

    await sb.from("liquidaciones").insert({
      propietario_id: propietarioId,
      property_id: propertyId,
      periodo,
      arriendo_bruto_clp: bruto,
      comision_clp: comision,
      gastos_clp: gastos,
      neto_propietario_clp: neto,
      estado: "pendiente",
    });
    created++;
  }

  return { created, propietarios: Object.keys(byPropietario).length };
}
