// app/admin/orden-visita/page.tsx — Crear Orden de Visita
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const COMMUNES = ["Las Condes", "Vitacura", "Lo Barnechea", "La Reina", "Providencia", "Ñuñoa", "Colina", "Huechuraba", "Santiago", "La Florida", "Peñalolén"];

type Match = { slug: string; title: string; commune: string | null; operation: string | null; price_uf: number | null; bedrooms: number | null; total_area: number | null; cover_image: string | null };

export default function OrdenVisitaPage() {
  const [secret, setSecret] = useState("");
  useEffect(() => { const s = sessionStorage.getItem("sync_secret") || ""; setSecret(s); }, []);

  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [orderResult, setOrderResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  async function searchAndCreate(e: React.FormEvent<HTMLFormElement>, sendEmail: boolean) {
    e.preventDefault();
    if (!secret) { setError("Falta SYNC_SECRET — configúralo en /admin"); return; }
    setLoading(true); setError(null); setOrderResult(null);

    const fd = new FormData(e.currentTarget);
    const body = {
      client: {
        name: fd.get("client_name") as string,
        email: (fd.get("client_email") as string) || undefined,
        phone: (fd.get("client_phone") as string) || undefined,
      },
      filters: {
        operation: (fd.get("operation") as string) || null,
        property_type: (fd.get("property_type") as string) || null,
        commune: (fd.get("commune") as string) || null,
        min_price_uf: fd.get("min_price_uf") ? Number(fd.get("min_price_uf")) : null,
        max_price_uf: fd.get("max_price_uf") ? Number(fd.get("max_price_uf")) : null,
        min_bedrooms: fd.get("min_bedrooms") ? Number(fd.get("min_bedrooms")) : null,
        max_bedrooms: fd.get("max_bedrooms") ? Number(fd.get("max_bedrooms")) : null,
      },
      selected_slugs: sendEmail && selected.size > 0 ? Array.from(selected) : undefined,
      agent_note: (fd.get("agent_note") as string) || undefined,
      send_email: sendEmail,
    };

    try {
      const r = await fetch("/api/orden-visita", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!data.ok) { setError(data.error || "Error"); return; }
      if (sendEmail) {
        setOrderResult(data);
      } else {
        setMatches(data.properties || []);
        setSelected(new Set((data.properties || []).map((p: Match) => p.slug)));
      }
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  function toggleSlug(slug: string) {
    const next = new Set(selected);
    if (next.has(slug)) next.delete(slug); else next.add(slug);
    setSelected(next);
  }

  return (
    <main className="min-h-screen bg-white py-10 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-3xl text-[#0a0a0a]">Nueva Orden de Visita</h1>
            <p className="text-sm text-gray-500 mt-1">Buscá propiedades por criterios y enviá una selección personalizada al cliente.</p>
          </div>
          <Link href="/admin" className="text-xs text-[#dc2626] tracking-widest uppercase">← Panel</Link>
        </div>

        {!orderResult ? (
          <form onSubmit={(e) => searchAndCreate(e, false)} className="bg-white border border-[#e5e5e5] p-6 space-y-6">
            {/* Cliente */}
            <fieldset>
              <legend className="text-[10px] tracking-[0.3em] uppercase text-[#dc2626] mb-3">Datos del cliente</legend>
              <div className="grid md:grid-cols-3 gap-3">
                <Field label="Nombre *" name="client_name" required />
                <Field label="Email" name="client_email" type="email" />
                <Field label="Teléfono/WhatsApp" name="client_phone" type="tel" placeholder="+56 9 ..." />
              </div>
            </fieldset>

            {/* Filtros */}
            <fieldset>
              <legend className="text-[10px] tracking-[0.3em] uppercase text-[#dc2626] mb-3">Criterios de búsqueda</legend>
              <div className="grid md:grid-cols-3 gap-3">
                <SelectField label="Operación" name="operation" options={[{value: "", label: "Todas"}, {value: "sale", label: "Venta"}, {value: "rent", label: "Arriendo"}]} />
                <SelectField label="Tipo" name="property_type" options={[{value: "", label: "Todos"}, {value: "apartment", label: "Departamento"}, {value: "house", label: "Casa"}, {value: "office", label: "Oficina"}, {value: "land", label: "Terreno"}]} />
                <SelectField label="Comuna" name="commune" options={[{value: "", label: "Todas"}, ...COMMUNES.map(c => ({value: c, label: c}))]} />
              </div>
              <div className="grid md:grid-cols-4 gap-3 mt-3">
                <Field label="Precio min UF" name="min_price_uf" type="number" />
                <Field label="Precio max UF" name="max_price_uf" type="number" />
                <Field label="Dorm. min" name="min_bedrooms" type="number" />
                <Field label="Dorm. max" name="max_bedrooms" type="number" />
              </div>
              <div className="mt-3">
                <label className="block">
                  <span className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">Nota para el cliente (opcional)</span>
                  <textarea name="agent_note" rows={2} placeholder="Ej: Estas 3 son mis favoritas según lo que me contaste..." className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white focus:border-[#dc2626] focus:outline-none" />
                </label>
              </div>
            </fieldset>

            <button type="submit" disabled={loading} className="w-full bg-[#0a0a0a] text-white py-3 text-xs tracking-widest uppercase disabled:opacity-40">
              {loading ? "Buscando…" : "Buscar propiedades matcheadas"}
            </button>

            {error && <div className="bg-red-50 border border-red-200 text-red-800 p-3 text-sm">{error}</div>}

            {matches.length > 0 && (
              <div className="pt-6 border-t border-[#e5e5e5]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-serif text-xl text-[#0a0a0a]">{matches.length} propiedades encontradas</h3>
                  <div className="text-xs text-gray-500">Seleccioná las que le enviarás</div>
                </div>
                <div className="space-y-2 mb-6 max-h-[500px] overflow-y-auto">
                  {matches.map((p) => {
                    const isSel = selected.has(p.slug);
                    return (
                      <label key={p.slug} className={`flex gap-3 p-3 border cursor-pointer ${isSel ? "border-[#dc2626] bg-red-50/30" : "border-[#e5e5e5]"}`}>
                        <input type="checkbox" checked={isSel} onChange={() => toggleSlug(p.slug)} className="mt-1 w-4 h-4 accent-[#dc2626]" />
                        {p.cover_image && <img src={p.cover_image} alt="" className="w-24 h-16 object-cover" />}
                        <div className="flex-1">
                          <div className="text-[10px] tracking-widest uppercase text-[#dc2626]">{p.operation === "rent" ? "Arriendo" : "Venta"} · {p.commune}</div>
                          <div className="text-sm font-medium text-[#0a0a0a]">{p.title.slice(0, 90)}</div>
                          <div className="text-xs text-gray-600 mt-1">
                            {p.bedrooms} dorm · {p.total_area} m² · {p.price_uf ? `UF ${Math.round(p.price_uf).toLocaleString("es-CL")}` : "Consultar"}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={(e) => { const form = (e.target as HTMLElement).closest("form")!; searchAndCreate({preventDefault: () => {}, currentTarget: form} as any, true); }}
                  disabled={selected.size === 0 || loading}
                  className="w-full bg-[#dc2626] text-white py-3 text-xs tracking-widest uppercase disabled:opacity-40"
                >
                  📧 Enviar orden por email ({selected.size} propiedades)
                </button>
              </div>
            )}
          </form>
        ) : (
          <div className="bg-white border border-[#e5e5e5] p-8 text-center">
            <div className="text-4xl mb-3">✅</div>
            <h2 className="font-serif text-2xl text-[#0a0a0a] mb-2">Orden enviada</h2>
            <p className="text-sm text-gray-600 mb-6">Orden ID: <code>{orderResult.order_id?.slice(0, 8)}</code> · {orderResult.matched} propiedades</p>
            <button onClick={() => { setOrderResult(null); setMatches([]); setSelected(new Set()); }} className="bg-[#0a0a0a] text-white px-6 py-3 text-xs tracking-widest uppercase">
              Crear otra orden
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function Field({ label, name, type = "text", placeholder, required }: { label: string; name: string; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">{label}</span>
      <input name={name} type={type} placeholder={placeholder} required={required} className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white focus:border-[#dc2626] focus:outline-none" />
    </label>
  );
}

function SelectField({ label, name, options }: { label: string; name: string; options: Array<{value: string; label: string}> }) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">{label}</span>
      <select name={name} className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white focus:border-[#dc2626] focus:outline-none">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
