// app/admin/crm/[id]/page.tsx — Detalle lead con matches, actividades, notas
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [secret, setSecret] = useState("");
  const [data, setData] = useState<any>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = sessionStorage.getItem("sync_secret") || "";
    setSecret(s);
    if (s) load(s);
  }, [id]);

  async function load(s: string) {
    setLoading(true);
    const res = await fetch(`/api/crm/leads/${id}`, { headers: { Authorization: `Bearer ${s}` } });
    setData(await res.json());
    setLoading(false);
  }

  async function addNote() {
    if (!note.trim()) return;
    await fetch("/api/crm/activities", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ lead_id: id, contact_id: data.lead.contact_id, kind: "note", body: note }),
    });
    setNote("");
    load(secret);
  }

  async function move(stage: string) {
    await fetch(`/api/crm/leads/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    load(secret);
  }

  if (loading || !data?.lead) return <main className="min-h-screen bg-white p-8"><p>Cargando…</p></main>;
  const c = data.lead.crm_contacts;

  return (
    <main className="min-h-screen bg-[#fafafa] p-6">
      <div className="max-w-6xl mx-auto">
        <Link href="/admin/crm" className="text-sm text-gray-600 hover:text-[#dc2626]">← Volver al tablero</Link>
        <div className="grid grid-cols-3 gap-6 mt-4">
          {/* Columna izquierda: Info + acciones */}
          <div className="col-span-1 space-y-4">
            <div className="bg-white border p-5 rounded">
              <h1 className="font-serif text-2xl text-[#0a0a0a]">{c.full_name}</h1>
              <div className="text-sm text-gray-600 mt-1">
                {c.email && <div>{c.email}</div>}
                {c.phone && <div>{c.phone}</div>}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {c.phone && (
                  <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" className="text-xs bg-[#25D366] text-white px-3 py-1.5">
                    WhatsApp
                  </a>
                )}
                {c.email && (
                  <a href={`mailto:${c.email}`} className="text-xs bg-[#0a0a0a] text-white px-3 py-1.5">Email</a>
                )}
              </div>
            </div>

            <div className="bg-white border p-5 rounded">
              <div className="text-xs uppercase tracking-widest text-gray-500 mb-2">Etapa actual</div>
              <select value={data.lead.stage} onChange={(e) => move(e.target.value)} className="w-full border px-3 py-2">
                {["nuevo", "contactado", "calificado", "visita_agendada", "oferta", "ganado", "perdido"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="bg-white border p-5 rounded">
              <div className="text-xs uppercase tracking-widest text-gray-500 mb-2">Preferencias</div>
              <div className="text-sm space-y-1">
                <div>Operación: <strong>{data.lead.operation || "-"}</strong></div>
                <div>Presupuesto: <strong>UF {data.lead.budget_min_uf || 0} - {data.lead.budget_max_uf || "∞"}</strong></div>
                <div>Comunas: <strong>{data.lead.preferred_communes?.join(", ") || "-"}</strong></div>
                <div>Dorms min: <strong>{data.lead.min_bedrooms || "-"}</strong></div>
              </div>
              {data.lead.free_text_wants && <p className="text-xs text-gray-600 mt-3 italic">"{data.lead.free_text_wants}"</p>}
            </div>
          </div>

          {/* Columna central: Actividad */}
          <div className="col-span-1 space-y-4">
            <div className="bg-white border p-5 rounded">
              <div className="text-xs uppercase tracking-widest text-gray-500 mb-3">Registrar nota</div>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: llamé por WhatsApp, quedó de confirmar visita el viernes 15hs" className="w-full border px-3 py-2 text-sm h-24" />
              <button onClick={addNote} className="bg-[#dc2626] text-white px-4 py-2 text-xs tracking-widest uppercase mt-2">+ Añadir</button>
            </div>

            <div className="bg-white border p-5 rounded">
              <div className="text-xs uppercase tracking-widest text-gray-500 mb-3">Historial</div>
              {data.activities?.length === 0 && <p className="text-sm text-gray-400">Sin actividad aún</p>}
              <div className="space-y-3">
                {data.activities?.map((a: any) => (
                  <div key={a.id} className="border-l-2 border-[#dc2626] pl-3 pb-2">
                    <div className="text-xs text-gray-500 uppercase tracking-widest">{a.kind} · {new Date(a.created_at).toLocaleString("es-CL")}</div>
                    <div className="text-sm mt-1">{a.body}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Columna derecha: Matches */}
          <div className="col-span-1">
            <div className="bg-white border p-5 rounded">
              <div className="text-xs uppercase tracking-widest text-gray-500 mb-3">Sugerencias de propiedades</div>
              {data.matches?.length === 0 && <p className="text-sm text-gray-400">No hay matches (agregá preferencias)</p>}
              <div className="space-y-3">
                {data.matches?.map((m: any) => (
                  <a key={m.property.id} target="_blank" href={`/propiedades/${m.property.slug}`} className="block border rounded p-3 hover:border-[#dc2626]">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium truncate max-w-[180px]">{m.property.title}</div>
                      <div className="text-xs font-bold text-[#dc2626]">{m.score}%</div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{m.property.commune} · UF {m.property.price_uf} · {m.property.bedrooms}D</div>
                    {m.reasons?.length > 0 && <div className="text-[10px] text-yellow-600 mt-1">⚠ {m.reasons.join(" · ")}</div>}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
