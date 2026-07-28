// app/admin/reportes/page.tsx — reportes ejecutivos
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

function getSecret(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("sync_secret") || sessionStorage.getItem("sync_secret") || "";
}

export default function ReportesPage() {
  const [secret, setSecret] = useState("");
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const s = getSecret();
    setSecret(s);
    if (s) load(s);
  }, []);

  async function load(s: string) {
    const r = await fetch("/api/reportes", { headers: { Authorization: `Bearer ${s}` } });
    setData(await r.json());
  }

  if (!secret) return <main className="p-8">Setea tu sync_secret en <Link href="/admin" className="text-red-600">/admin</Link></main>;
  if (!data) return <main className="p-8">Cargando…</main>;

  const clp = (n: number) => `$${(n || 0).toLocaleString("es-CL")}`;

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="font-serif text-3xl mb-6">Reportes ejecutivos</h1>

        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card label="Propiedades activas" value={data.propiedades_activas} />
          <Card label="Contratos vigentes" value={data.contratos_activos} />
          <Card label="Arriendo mensual" value={clp(data.arriendo_mensual_total)} />
          <Card label="Leads abiertos" value={data.leads_abiertos} />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <Card label="Vacantes" value={data.vacantes} />
          <Card label="% Ocupación" value={`${data.ocupacion_pct}%`} />
          <Card label="Comisión estimada mensual" value={clp(data.comision_mensual_estimada)} />
          <Card label="Vencen próximos 60 días" value={data.contratos_vencen_60d} />
        </div>

        <div className="bg-white border p-5 mb-6">
          <h2 className="font-serif text-xl mb-4">Cartera por comuna</h2>
          <div className="space-y-2">
            {data.por_comuna?.map((c: any) => (
              <div key={c.commune} className="flex items-center justify-between border-b pb-2">
                <div className="text-sm">{c.commune}</div>
                <div className="text-sm">{c.count} propiedades · valor cartera UF {c.valor_uf?.toLocaleString("es-CL")}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border p-5">
          <h2 className="font-serif text-xl mb-4">Recordatorios próximos</h2>
          {data.recordatorios?.length === 0 && <p className="text-sm text-gray-400">Nada pendiente</p>}
          <div className="space-y-2">
            {data.recordatorios?.map((r: any) => (
              <div key={r.id} className="border-l-2 border-[#dc2626] pl-3 py-1">
                <div className="text-sm font-medium">{r.titulo}</div>
                <div className="text-xs text-gray-500">{r.fecha_recordar}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function Card({ label, value }: { label: string; value: any }) {
  return (
    <div className="bg-white border p-5">
      <div className="text-xs uppercase tracking-widest text-gray-500">{label}</div>
      <div className="text-3xl font-serif text-[#0a0a0a] mt-2">{value}</div>
    </div>
  );
}
