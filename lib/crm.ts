// lib/crm.ts — Helpers para CRM leads / contacts / activities / matching
import { supabaseAdmin } from "./supabase";

export const LEAD_STAGES = [
  "nuevo",
  "contactado",
  "calificado",
  "visita_agendada",
  "oferta",
  "ganado",
  "perdido",
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const STAGE_LABELS: Record<LeadStage, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  calificado: "Calificado",
  visita_agendada: "Visita agendada",
  oferta: "Oferta",
  ganado: "Cerrado",
  perdido: "Perdido",
};

export type Contact = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: "buyer" | "tenant" | "owner" | "referrer" | "other" | null;
  source: string | null;
  tags: string[];
  notes: string | null;
};

export type Lead = {
  id: string;
  contact_id: string;
  stage: LeadStage;
  priority: "alta" | "media" | "baja";
  source: string | null;
  operation: "sale" | "rent" | "both" | null;
  budget_min_uf: number | null;
  budget_max_uf: number | null;
  preferred_communes: string[];
  preferred_types: string[];
  min_bedrooms: number | null;
  min_bathrooms: number | null;
  min_area: number | null;
  requires_parking: boolean | null;
  requires_pet_friendly: boolean | null;
  free_text_wants: string | null;
  interested_property_ids: string[];
  last_activity_at: string;
  won_property_id: string | null;
  lost_reason: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Crea o actualiza un contact + lead a partir de una interacción (chat, tasación, form).
 * Deduplica por email o phone si ya existe.
 */
export async function upsertLeadFromInteraction(input: {
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  source: string;
  operation?: "sale" | "rent" | null;
  budget_min_uf?: number | null;
  budget_max_uf?: number | null;
  preferred_communes?: string[];
  preferred_types?: string[];
  min_bedrooms?: number | null;
  free_text_wants?: string | null;
  interested_property_id?: string | null;
  activity_body?: string;
}) {
  const sb = supabaseAdmin();

  // 1. Buscar contact existente por email o phone
  let contactId: string | null = null;
  if (input.email) {
    const { data } = await sb.from("crm_contacts").select("id").eq("email", input.email).maybeSingle();
    if (data?.id) contactId = data.id;
  }
  if (!contactId && input.phone) {
    const { data } = await sb.from("crm_contacts").select("id").eq("phone", input.phone).maybeSingle();
    if (data?.id) contactId = data.id;
  }

  // 2. Crear contact si no existía
  if (!contactId) {
    const { data, error } = await sb
      .from("crm_contacts")
      .insert({
        full_name: input.full_name ?? "Sin nombre",
        email: input.email ?? null,
        phone: input.phone ?? null,
        source: input.source,
        role: input.operation === "rent" ? "tenant" : "buyer",
      })
      .select("id")
      .single();
    if (error) throw new Error(`crm_contacts insert: ${error.message}`);
    contactId = data!.id;
  }

  // 3. Buscar lead abierto (no ganado ni perdido) para este contacto
  const { data: openLead } = await sb
    .from("crm_leads")
    .select("id, interested_property_ids")
    .eq("contact_id", contactId!)
    .not("stage", "in", "(ganado,perdido)")
    .maybeSingle();

  let leadId: string;
  if (openLead) {
    leadId = openLead.id;
    // Update: append to interested_property_ids si viene una nueva
    if (input.interested_property_id) {
      const current = openLead.interested_property_ids ?? [];
      if (!current.includes(input.interested_property_id)) {
        await sb
          .from("crm_leads")
          .update({
            interested_property_ids: [...current, input.interested_property_id],
            last_activity_at: new Date().toISOString(),
          })
          .eq("id", leadId);
      }
    } else {
      await sb.from("crm_leads").update({ last_activity_at: new Date().toISOString() }).eq("id", leadId);
    }
  } else {
    const { data, error } = await sb
      .from("crm_leads")
      .insert({
        contact_id: contactId!,
        stage: "nuevo",
        priority: "media",
        source: input.source,
        operation: input.operation ?? null,
        budget_min_uf: input.budget_min_uf ?? null,
        budget_max_uf: input.budget_max_uf ?? null,
        preferred_communes: input.preferred_communes ?? [],
        preferred_types: input.preferred_types ?? [],
        min_bedrooms: input.min_bedrooms ?? null,
        free_text_wants: input.free_text_wants ?? null,
        interested_property_ids: input.interested_property_id ? [input.interested_property_id] : [],
      })
      .select("id")
      .single();
    if (error) throw new Error(`crm_leads insert: ${error.message}`);
    leadId = data!.id;
  }

  // 4. Registrar actividad
  if (input.activity_body) {
    await sb.from("crm_activities").insert({
      lead_id: leadId,
      contact_id: contactId,
      kind: "system",
      body: input.activity_body,
      metadata: { source: input.source },
    });
  }

  return { leadId, contactId };
}

/**
 * Sugiere propiedades para un lead según sus preferencias.
 * Score simple: 100 base, resta puntos por mismatch.
 */
export async function findMatchesForLead(leadId: string, limit = 10) {
  const sb = supabaseAdmin();
  const { data: lead } = await sb.from("crm_leads").select("*").eq("id", leadId).single();
  if (!lead) return [];

  const filters: any[] = [];
  let q = sb.from("properties").select("*").limit(200);

  if (lead.operation && lead.operation !== "both") q = q.eq("operation", lead.operation);
  if (lead.preferred_communes?.length) q = q.in("commune", lead.preferred_communes);
  if (lead.preferred_types?.length) q = q.in("property_type", lead.preferred_types);
  if (lead.min_bedrooms) q = q.gte("bedrooms", lead.min_bedrooms);
  if (lead.min_area) q = q.gte("total_area", lead.min_area);
  if (lead.budget_max_uf) q = q.lte("price_uf", lead.budget_max_uf * 1.15);
  if (lead.budget_min_uf) q = q.gte("price_uf", lead.budget_min_uf * 0.85);

  const { data: props } = await q;
  if (!props?.length) return [];

  return props
    .map((p) => {
      let score = 100;
      const reasons: string[] = [];
      if (lead.budget_max_uf && p.price_uf > lead.budget_max_uf) {
        const over = ((p.price_uf - lead.budget_max_uf) / lead.budget_max_uf) * 100;
        score -= over * 2;
        reasons.push(`+${over.toFixed(0)}% presupuesto`);
      }
      if (lead.min_bedrooms && p.bedrooms < lead.min_bedrooms) {
        score -= 30;
        reasons.push(`-${lead.min_bedrooms - p.bedrooms} dorms`);
      }
      return { property: p, score: Math.max(0, Math.round(score)), reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
