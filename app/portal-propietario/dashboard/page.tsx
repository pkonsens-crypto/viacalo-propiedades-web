// app/portal-propietario/dashboard/page.tsx — server component con datos del propietario
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPropietario() {
  const cookieStore = await cookies();
  const propId = cookieStore.get("prop_id")?.value;
  if (!propId) redirect("/portal-propietario");

  const sb = supabaseAdmin();
  const { data: prop } = await sb.from("propietarios").select("*").eq("id", propId).maybeSingle();
  if (!prop) redirect("/portal-propietario?error=no_prop");

  const { data: rel } = await sb
    .from("propietarios_propiedades")
    .select("property_id, ownership_pct, properties(*)")
    .eq("propietario_id", propId);

  const propiedades = (rel ?? []).map((r: any) => ({ ...r.properties, ownership_pct: r.ownership_pct }));

  const propertyIds = propiedades.map((p) => p.id);

  const { data: contratos } = propertyIds.length
    ? await sb.from("contratos").select("*").in("property_id", propertyIds).eq("estado", "activo")
    : { data: [] };

  const { data: liqs } = await sb
    .from("liquidaciones")
    .select("*")
    .eq("propietario_id", propId)
    .order("periodo", { ascending: false })
    .limit(12);

  const totalMensual = (contratos ?? []).reduce((a: number, c: any) => a + (c.monto_clp ?? 0), 0);
  const ultimaLiq = liqs?.[0];

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-3xl text-[#0a0a0a]">Hola, {prop.full_name.split(" ")[0]}</h1>
            <p className="text-sm text-gray-600">Portal de propietario · Vía Caló</p>
          </div>
          <form action="/api/propietarios/logout" method="POST"><button className="text-xs text-gray-500 uppercase tracking-widest">Cerrar sesión</button></form>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white border p-5">
            <div className="text-xs uppercase text-gray-500 tracking-widest">Mis propiedades</div>
            <div className="text-3xl font-serif text-[#0a0a0a] mt-2">{propiedades.length}</div>
          </div>
          <div className="bg-white border p-5">
            <div className="text-xs uppercase text-gray-500 tracking-widest">Arriendo mensual (bruto)</div>
            <div className="text-3xl font-serif text-[#0a0a0a] mt-2">${totalMensual.toLocaleString("es-CL")}</div>
          </div>
          <div className="bg-white border p-5">
            <div className="text-xs uppercase text-gray-500 tracking-widest">Última liquidación</div>
            <div className="text-3xl font-serif text-[#0a0a0a] mt-2">${(ultimaLiq?.neto_propietario_clp ?? 0).toLocaleString("es-CL")}</div>
            {ultimaLiq && <div className="text-xs text-gray-500 mt-1">{new Date(ultimaLiq.periodo).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}</div>}
          </div>
        </div>

        {/* Propiedades */}
        <div className="bg-white border p-5 mb-6">
          <h2 className="font-serif text-xl mb-4">Mis propiedades</h2>
          <div className="space-y-3">
            {propiedades.map((p) => (
              <div key={p.id} className="border-b pb-3">
                <div className="font-medium">{p.title}</div>
                <div className="text-xs text-gray-500">{p.commune} · {p.property_type} · {p.bedrooms}D {p.bathrooms_full ?? 0}B · {p.total_area}m²</div>
              </div>
            ))}
          </div>
        </div>

        {/* Liquidaciones */}
        <div className="bg-white border p-5">
          <h2 className="font-serif text-xl mb-4">Historial de liquidaciones</h2>
          {liqs?.length === 0 && <p className="text-sm text-gray-400">Aún no hay liquidaciones registradas</p>}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b text-xs uppercase text-gray-500">
                <th className="py-2">Período</th>
                <th>Arriendo</th>
                <th>Comisión</th>
                <th>Gastos</th>
                <th>Neto a ti</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {liqs?.map((l: any) => (
                <tr key={l.id} className="border-b">
                  <td className="py-2">{new Date(l.periodo).toLocaleDateString("es-CL", { month: "short", year: "numeric" })}</td>
                  <td>${(l.arriendo_bruto_clp ?? 0).toLocaleString("es-CL")}</td>
                  <td>${(l.comision_clp ?? 0).toLocaleString("es-CL")}</td>
                  <td>${(l.gastos_clp ?? 0).toLocaleString("es-CL")}</td>
                  <td><strong>${(l.neto_propietario_clp ?? 0).toLocaleString("es-CL")}</strong></td>
                  <td><span className={`text-xs px-2 py-0.5 ${l.estado === "pagada" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{l.estado}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
