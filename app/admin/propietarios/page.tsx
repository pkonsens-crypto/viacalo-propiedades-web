// app/admin/propietarios/page.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

function getSecret(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("sync_secret") || sessionStorage.getItem("sync_secret") || "";
}

export default function PropietariosPage() {
  const [secret, setSecret] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    const s = getSecret();
    setSecret(s);
    if (s) load(s);
  }, []);

  async function load(s: string) {
    const res = await fetch("/api/propietarios", { headers: { Authorization: `Bearer ${s}` } });
    const j = await res.json();
    setRows(j.propietarios ?? []);
  }

  if (!secret) return <main className="p-8">Setea tu sync_secret en <Link href="/admin" className="text-red-600">/admin</Link></main>;

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl">Propietarios</h1>
            <p className="text-sm text-gray-600">Cartera de dueños que administrás</p>
          </div>
          <button onClick={() => setShowNew(true)} className="bg-[#dc2626] text-white px-4 py-2 text-xs tracking-widest uppercase">+ Nuevo propietario</button>
        </div>
        <div className="bg-white border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr className="text-left text-xs uppercase tracking-widest text-gray-500">
                <th className="p-3">Nombre</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Comisión</th>
                <th>Último acceso</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-medium">{r.full_name}</td>
                  <td>{r.email}</td>
                  <td>{r.phone}</td>
                  <td>{r.commission_pct}%</td>
                  <td className="text-xs text-gray-500">{r.last_login_at ? new Date(r.last_login_at).toLocaleDateString("es-CL") : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showNew && <NewPropModal secret={secret} onClose={() => { setShowNew(false); load(secret); }} />}
    </main>
  );
}

function NewPropModal({ secret, onClose }: { secret: string; onClose: () => void }) {
  const [form, setForm] = useState<any>({ commission_pct: 8 });
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white p-6 rounded max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-serif text-2xl mb-4">Nuevo propietario</h2>
        <div className="space-y-3">
          <input placeholder="Nombre completo" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input placeholder="RUT" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, rut: e.target.value })} />
          <input placeholder="Email" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Teléfono" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input placeholder="% comisión" type="number" defaultValue={8} className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, commission_pct: Number(e.target.value) })} />
          <input placeholder="Banco" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
          <input placeholder="Cuenta bancaria" className="w-full border px-3 py-2" onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })} />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-xs uppercase tracking-widest">Cancelar</button>
          <button onClick={async () => {
            await fetch("/api/propietarios", { method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify(form) });
            onClose();
          }} className="bg-[#dc2626] text-white px-4 py-2 text-xs uppercase tracking-widest">Guardar</button>
        </div>
      </div>
    </div>
  );
}
