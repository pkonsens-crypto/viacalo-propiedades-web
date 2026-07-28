// app/admin/cobros/page.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

function getSecret(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("sync_secret") || sessionStorage.getItem("sync_secret") || "";
}

export default function CobrosPage() {
  const [secret, setSecret] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const s = getSecret();
    setSecret(s);
    if (s) load(s);
  }, []);

  async function load(s: string) {
    const r = await fetch("/api/cobros", { headers: { Authorization: `Bearer ${s}` } });
    setRows((await r.json()).cobros ?? []);
  }

  async function generar(action: string) {
    setMsg("Generando…");
    const r = await fetch("/api/cobros", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const j = await r.json();
    setMsg(`✅ ${JSON.stringify(j)}`);
    load(secret);
  }

  async function marcarPagado(id: string) {
    await fetch("/api/cobros", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, patch: { estado: "pagado", fecha_pago: new Date().toISOString().slice(0, 10) } }),
    });
    load(secret);
  }

  if (!secret) return <main className="p-8">Setea tu sync_secret en <Link href="/admin" className="text-red-600">/admin</Link></main>;

  const badge = (e: string) => {
    const m: any = { pendiente: "bg-yellow-100 text-yellow-800", emitido: "bg-blue-100 text-blue-800", pagado: "bg-green-100 text-green-800", vencido: "bg-red-100 text-red-800", anulado: "bg-gray-100 text-gray-800" };
    return <span className={`text-xs px-2 py-0.5 ${m[e] || ""}`}>{e}</span>;
  };

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl">Cobros mensuales</h1>
            <p className="text-sm text-gray-600">Arriendos por cobrar y pagados</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => generar("generar_mensuales")} className="border border-[#0a0a0a] px-4 py-2 text-xs uppercase tracking-widest">Generar cobros del mes</button>
            <button onClick={() => generar("generar_liquidaciones")} className="bg-[#dc2626] text-white px-4 py-2 text-xs uppercase tracking-widest">Liquidar propietarios</button>
          </div>
        </div>
        {msg && <p className="text-sm text-gray-700 mb-4">{msg}</p>}
        <div className="bg-white border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr className="text-left text-xs uppercase text-gray-500 tracking-widest">
                <th className="p-3">Período</th>
                <th>Propiedad</th>
                <th>Arrendatario</th>
                <th>Monto</th>
                <th>Vence</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b">
                  <td className="p-3 text-xs">{new Date(c.periodo).toLocaleDateString("es-CL", { month: "short", year: "numeric" })}</td>
                  <td className="text-sm">{c.contratos?.properties?.title || "-"}</td>
                  <td className="text-sm">{c.contratos?.crm_contacts?.full_name || "-"}</td>
                  <td className="text-sm font-medium">${c.monto_clp?.toLocaleString("es-CL")}</td>
                  <td className="text-xs">{c.fecha_vencimiento}</td>
                  <td>{badge(c.estado)}</td>
                  <td>{c.estado !== "pagado" && <button onClick={() => marcarPagado(c.id)} className="text-xs text-green-700 hover:underline">Marcar pagado</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
