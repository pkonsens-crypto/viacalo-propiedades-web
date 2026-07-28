// app/admin/crm/page.tsx — Kanban de leads
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const STAGES = [
  { key: "nuevo", label: "Nuevo", color: "#8b8b8b" },
  { key: "contactado", label: "Contactado", color: "#3b82f6" },
  { key: "calificado", label: "Calificado", color: "#8b5cf6" },
  { key: "visita_agendada", label: "Visita", color: "#f59e0b" },
  { key: "oferta", label: "Oferta", color: "#eab308" },
  { key: "ganado", label: "Cerrado", color: "#22c55e" },
  { key: "perdido", label: "Perdido", color: "#ef4444" },
];

type Lead = {
  id: string;
  stage: string;
  priority: string;
  operation: string | null;
  budget_max_uf: number | null;
  preferred_communes: string[];
  free_text_wants: string | null;
  last_activity_at: string;
  source: string | null;
  crm_contacts: { full_name: string; email: string | null; phone: string | null };
};

export default function CrmPage() {
  const [secret, setSecret] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const s = sessionStorage.getItem("sync_secret") || "";
    setSecret(s);
    if (s) load(s);
  }, []);

  async function load(s: string) {
    setLoading(true);
    const res = await fetch("/api/crm/leads", { headers: { Authorization: `Bearer ${s}` } });
    const j = await res.json();
    setLeads(j.leads ?? []);
    setLoading(false);
  }

  async function moveStage(leadId: string, newStage: string) {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: newStage } : l)));
    await fetch(`/api/crm/leads/${leadId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ stage: newStage }),
    });
  }

  if (!secret) {
    return (
      <main className="min-h-screen bg-white p-8">
        <p>Necesitás setear tu <code>sync_secret</code> desde <Link href="/admin" className="text-red-600 underline">/admin</Link> primero.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafafa] p-4">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-4xl text-[#0a0a0a]">CRM Leads</h1>
            <p className="text-sm text-gray-600">Tablero de prospectos — arrastralos entre etapas</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => load(secret)}
              className="border border-[#0a0a0a] px-4 py-2 text-xs tracking-widest uppercase"
            >
              ↻ Refrescar
            </button>
            <button
              onClick={() => setShowNew(true)}
              className="bg-[#dc2626] text-white px-4 py-2 text-xs tracking-widest uppercase"
            >
              + Nuevo lead
            </button>
          </div>
        </div>

        {loading && <p className="text-sm text-gray-500 mb-4">Cargando…</p>}

        <div className="grid grid-cols-7 gap-3">
          {STAGES.map((s) => {
            const stageLeads = leads.filter((l) => l.stage === s.key);
            return (
              <div key={s.key} className="bg-white border border-gray-200 rounded p-3 min-h-[400px]">
                <div className="flex items-center justify-between mb-3 pb-2 border-b" style={{ borderColor: s.color }}>
                  <div className="text-xs font-bold uppercase tracking-wide" style={{ color: s.color }}>
                    {s.label}
                  </div>
                  <div className="text-xs text-gray-500">{stageLeads.length}</div>
                </div>
                <div className="space-y-2">
                  {stageLeads.map((l) => (
                    <LeadCard key={l.id} lead={l} onMove={moveStage} stages={STAGES} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {showNew && <NewLeadModal secret={secret} onClose={() => { setShowNew(false); load(secret); }} />}
      </div>
    </main>
  );
}

function LeadCard({ lead, onMove, stages }: { lead: Lead; onMove: (id: string, stage: string) => void; stages: any[] }) {
  const name = lead.crm_contacts?.full_name || "Sin nombre";
  return (
    <Link
      href={`/admin/crm/${lead.id}`}
      className="block bg-white border border-gray-200 rounded p-3 hover:border-[#dc2626] transition"
    >
      <div className="text-sm font-medium text-[#0a0a0a] truncate">{name}</div>
      {lead.operation && <div className="text-xs text-gray-500 mt-1">{lead.operation === "sale" ? "Venta" : "Arriendo"}{lead.budget_max_uf ? ` · hasta UF ${lead.budget_max_uf}` : ""}</div>}
      {lead.preferred_communes?.length ? (
        <div className="text-xs text-gray-500 mt-0.5 truncate">{lead.preferred_communes.slice(0, 2).join(", ")}</div>
      ) : null}
      {lead.source && <div className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider">{lead.source}</div>}
      <select
        onClick={(e) => e.preventDefault()}
        onChange={(e) => onMove(lead.id, e.target.value)}
        value={lead.stage}
        className="text-xs mt-2 border border-gray-200 rounded px-1 py-0.5 w-full"
      >
        {stages.map((s) => (
          <option key={s.key} value={s.key}>{s.label}</option>
        ))}
      </select>
    </Link>
  );
}

function NewLeadModal({ secret, onClose }: { secret: string; onClose: () => void }) {
  const [form, setForm] = useState<any>({ full_name: "", email: "", phone: "", operation: "sale", source: "manual" });
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await fetch("/api/crm/leads", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">Nuevo lead</h2>
        <div className="space-y-3">
          <input placeholder="Nombre" className="w-full border px-3 py-2 text-sm" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input placeholder="Email" className="w-full border px-3 py-2 text-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Teléfono" className="w-full border px-3 py-2 text-sm" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <select className="w-full border px-3 py-2 text-sm" value={form.operation} onChange={(e) => setForm({ ...form, operation: e.target.value })}>
            <option value="sale">Venta</option>
            <option value="rent">Arriendo</option>
            <option value="both">Ambos</option>
          </select>
          <input placeholder="Presupuesto máx UF" type="number" className="w-full border px-3 py-2 text-sm" onChange={(e) => setForm({ ...form, budget_max_uf: Number(e.target.value) })} />
          <textarea placeholder="Qué está buscando..." className="w-full border px-3 py-2 text-sm h-20" onChange={(e) => setForm({ ...form, free_text_wants: e.target.value })} />
        </div>
        <div className="flex gap-2 mt-4 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-xs tracking-widest uppercase">Cancelar</button>
          <button disabled={saving} onClick={save} className="bg-[#dc2626] text-white px-4 py-2 text-xs tracking-widest uppercase disabled:opacity-40">{saving ? "…" : "Crear"}</button>
        </div>
      </div>
    </div>
  );
}
