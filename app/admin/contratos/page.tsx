// app/admin/contratos/page.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CONTRATO_TEMPLATES } from "@/lib/contratos";

function getSecret(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("sync_secret") || sessionStorage.getItem("sync_secret") || "";
}

export default function ContratosPage() {
  const [secret, setSecret] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    const s = getSecret();
    setSecret(s);
    if (s) load(s);
  }, []);

  async function load(s: string) {
    const r = await fetch("/api/contratos", { headers: { Authorization: `Bearer ${s}` } });
    const j = await r.json();
    setRows(j.contratos ?? []);
  }

  if (!secret) return <main className="p-8">Setea tu sync_secret en <Link href="/admin" className="text-red-600">/admin</Link></main>;

  const badge = (estado: string) => {
    const map: any = { borrador: "bg-gray-100", enviado_firma: "bg-yellow-100", firmado: "bg-blue-100", activo: "bg-green-100", vencido: "bg-red-100", cancelado: "bg-gray-100" };
    return <span className={`text-xs px-2 py-0.5 ${map[estado] || "bg-gray-100"}`}>{estado}</span>;
  };

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl">Contratos</h1>
            <p className="text-sm text-gray-600">Arriendos, ventas y mandatos</p>
          </div>
          <button onClick={() => setShowNew(true)} className="bg-[#dc2626] text-white px-4 py-2 text-xs tracking-widest uppercase">+ Nuevo contrato</button>
        </div>
        <div className="bg-white border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr className="text-left text-xs uppercase text-gray-500 tracking-widest">
                <th className="p-3">Tipo</th>
                <th>Propiedad</th>
                <th>Propietario</th>
                <th>Arrendatario</th>
                <th>Monto</th>
                <th>Vence</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b">
                  <td className="p-3 uppercase text-xs">{c.tipo}</td>
                  <td className="text-sm">{c.properties?.title || "-"}</td>
                  <td className="text-sm">{c.propietarios?.full_name || "-"}</td>
                  <td className="text-sm">{c.crm_contacts?.full_name || "-"}</td>
                  <td className="text-sm">{c.monto_uf ? `UF ${c.monto_uf}` : c.monto_clp ? `$${c.monto_clp.toLocaleString("es-CL")}` : "-"}</td>
                  <td className="text-xs">{c.fecha_termino ? new Date(c.fecha_termino).toLocaleDateString("es-CL") : "-"}</td>
                  <td>{badge(c.estado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showNew && <NewContratoModal secret={secret} onClose={() => { setShowNew(false); load(secret); }} />}
    </main>
  );
}

function NewContratoModal({ secret, onClose }: { secret: string; onClose: () => void }) {
  const [form, setForm] = useState<any>({ tipo: "arriendo", template_key: "arriendo", garantia_meses: 1, frecuencia_pago: "mensual", reajuste: "IPC" });
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 overflow-auto p-4" onClick={onClose}>
      <div className="bg-white p-6 rounded max-w-lg w-full my-8" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-serif text-2xl mb-4">Nuevo contrato</h2>
        <div className="space-y-3">
          <select className="w-full border px-3 py-2" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value, template_key: e.target.value })}>
            {Object.entries(CONTRATO_TEMPLATES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
          </select>
          <input placeholder="Property ID" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, property_id: e.target.value })} />
          <input placeholder="Propietario ID" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, propietario_id: e.target.value })} />
          <input placeholder="Arrendatario Contact ID" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, arrendatario_contact_id: e.target.value })} />
          <input placeholder="Monto CLP mensual" type="number" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, monto_clp: Number(e.target.value) })} />
          <div className="grid grid-cols-2 gap-2">
            <input type="date" className="border px-3 py-2" onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} />
            <input type="date" className="border px-3 py-2" onChange={(e) => setForm({ ...form, fecha_termino: e.target.value })} />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-xs uppercase tracking-widest">Cancelar</button>
          <button onClick={async () => {
            await fetch("/api/contratos", { method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify(form) });
            onClose();
          }} className="bg-[#dc2626] text-white px-4 py-2 text-xs uppercase tracking-widest">Guardar</button>
        </div>
      </div>
    </div>
  );
}
