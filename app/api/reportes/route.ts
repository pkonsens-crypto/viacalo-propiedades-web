// app/api/reportes/route.ts — KPIs ejecutivos
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ok(req: Request) {
  return req.headers.get("authorization") === `Bearer ${process.env.SYNC_SECRET}`;
}

export async function GET(req: Request) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin();

  const [
    { count: propiedades },
    { data: contratos },
    { count: leadsAbiertos },
    { data: recordatorios },
    { data: props },
  ] = await Promise.all([
    sb.from("properties").select("*", { count: "exact", head: true }),
    sb.from("contratos").select("monto_clp, fecha_termino, estado, propietarios(commission_pct)").eq("estado", "activo"),
    sb.from("crm_leads").select("*", { count: "exact", head: true }).not("stage", "in", "(ganado,perdido)"),
    sb.from("recordatorios").select("*").eq("enviado", false).order("fecha_recordar").limit(20),
    sb.from("properties").select("commune, price_uf"),
  ]);

  const arriendoMensualTotal = (contratos ?? []).reduce((a, c) => a + (c.monto_clp ?? 0), 0);
  const comisionMensualEstimada = (contratos ?? []).reduce((a, c) => {
    const pct = (c.propietarios as any)?.commission_pct ?? 8;
    return a + (c.monto_clp ?? 0) * (pct / 100);
  }, 0);

  const in60 = new Date();
  in60.setDate(in60.getDate() + 60);
  const vencen60d = (contratos ?? []).filter((c: any) => c.fecha_termino && new Date(c.fecha_termino) <= in60).length;

  const contratosActivos = contratos?.length ?? 0;
  const propTotal = propiedades ?? 0;
  const vacantes = Math.max(0, propTotal - contratosActivos);
  const ocupacionPct = propTotal > 0 ? Math.round((contratosActivos / propTotal) * 100) : 0;

  const comunaMap: Record<string, { count: number; valor_uf: number }> = {};
  for (const p of props ?? []) {
    if (!p.commune) continue;
    if (!comunaMap[p.commune]) comunaMap[p.commune] = { count: 0, valor_uf: 0 };
    comunaMap[p.commune].count++;
    comunaMap[p.commune].valor_uf += Number(p.price_uf ?? 0);
  }
  const porComuna = Object.entries(comunaMap)
    .map(([commune, v]) => ({ commune, ...v }))
    .sort((a, b) => b.count - a.count);

  return NextResponse.json({
    propiedades_activas: propTotal,
    contratos_activos: contratosActivos,
    arriendo_mensual_total: arriendoMensualTotal,
    comision_mensual_estimada: Math.round(comisionMensualEstimada),
    leads_abiertos: leadsAbiertos ?? 0,
    vacantes,
    ocupacion_pct: ocupacionPct,
    contratos_vencen_60d: vencen60d,
    por_comuna: porComuna,
    recordatorios: recordatorios ?? [],
  });
}
