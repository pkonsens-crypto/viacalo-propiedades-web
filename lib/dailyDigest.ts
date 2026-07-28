// lib/dailyDigest.ts — Reporte diario de leads para Caterina
import { supabaseAdmin } from "@/lib/supabase";

export type LeadSummary = {
  id: string;
  created_at: string;
  source: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  lead_score: number;
  status: string;
  interested_property_slug: string | null;
  last_message_from_user: string;
  last_message_from_lizzie: string;
  message_count: number;
  whatsapp_url: string | null;
};

export type PropertyDemand = {
  slug: string;
  title: string;
  commune: string | null;
  price_uf: number | null;
  total_area: number | null;
  mentions: number;
  via_chat: number;
  via_portal: number;
};

export type DigestData = {
  date: string;
  totals: {
    new_conversations: number;
    web_conversations: number;
    portal_conversations: number;
    tasaciones: number;
    handoffs_to_whatsapp: number;
  };
  hot_leads: LeadSummary[];
  warm_leads: LeadSummary[];
  property_demand: PropertyDemand[];
  promotion_suggestions: PropertyDemand[];
};

function lastMessage(messages: any[], role: "user" | "assistant"): string {
  if (!Array.isArray(messages)) return "";
  const filtered = messages.filter((m) => m?.role === role);
  const last = filtered[filtered.length - 1];
  return (last?.content || "").slice(0, 280);
}

function compactTitle(t: string | null): string {
  if (!t) return "Propiedad";
  return t.replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function buildWhatsappContextLink(lead: LeadSummary): string {
  const ctx = lead.last_message_from_user ? lead.last_message_from_user.slice(0, 240) : "Quiero responder un lead nuevo";
  const slug = lead.interested_property_slug ? ` (propiedad: ${lead.interested_property_slug})` : "";
  const txt = `Lead via ${lead.source === "portal_inmobiliario" ? "Portal Inmobiliario" : "sitio web"}: "${ctx}"${slug}`;
  return `https://wa.me/56961564098?text=${encodeURIComponent(txt)}`;
}

/**
 * Obtiene los datos del último día para el digest.
 */
export async function collectDigestData(): Promise<DigestData> {
  const sb = supabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Leads (chat_leads) últimas 24h
  const { data: leadsRaw } = await sb
    .from("chat_leads")
    .select("*")
    .gte("updated_at", since)
    .order("lead_score", { ascending: false });

  const leads = (leadsRaw || []) as any[];

  // Tasaciones últimas 24h
  let tasacionesCount = 0;
  try {
    const { count } = await sb
      .from("tasacion_leads")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since);
    tasacionesCount = count || 0;
  } catch {}

  // Catalog para resolver títulos
  const { data: catalogRaw } = await sb
    .from("properties_public")
    .select("slug, title, commune, price_uf, total_area")
    .limit(200);
  const catalog = new Map<string, { title: string; commune: string | null; price_uf: number | null; total_area: number | null }>();
  (catalogRaw || []).forEach((p: any) => catalog.set(p.slug, p));

  // Mapear leads
  const leadSummaries: LeadSummary[] = leads.map((l: any) => {
    const summary: LeadSummary = {
      id: l.id,
      created_at: l.created_at,
      source: l.source,
      name: l.name,
      email: l.email,
      phone: l.phone,
      lead_score: l.lead_score || 0,
      status: l.status,
      interested_property_slug: l.interested_property_slug,
      last_message_from_user: lastMessage(l.messages, "user"),
      last_message_from_lizzie: lastMessage(l.messages, "assistant"),
      message_count: Array.isArray(l.messages) ? l.messages.length : 0,
      whatsapp_url: null,
    };
    summary.whatsapp_url = buildWhatsappContextLink(summary);
    return summary;
  });

  const hotLeads = leadSummaries.filter((l) => l.lead_score >= 60);
  const warmLeads = leadSummaries.filter((l) => l.lead_score >= 30 && l.lead_score < 60);

  const webCount = leadSummaries.filter((l) => l.source === "web").length;
  const portalCount = leadSummaries.filter((l) => l.source === "portal_inmobiliario").length;
  const handoffs = leadSummaries.filter((l) => l.status === "handoff").length;

  // Propiedades más mencionadas (por mentions explícitas en interested_property_slug)
  const demandMap = new Map<string, PropertyDemand>();
  leadSummaries.forEach((l) => {
    if (!l.interested_property_slug) return;
    const slug = l.interested_property_slug;
    const meta = catalog.get(slug);
    const cur = demandMap.get(slug) || {
      slug,
      title: compactTitle(meta?.title || slug),
      commune: meta?.commune || null,
      price_uf: meta?.price_uf || null,
      total_area: meta?.total_area || null,
      mentions: 0,
      via_chat: 0,
      via_portal: 0,
    };
    cur.mentions += 1;
    if (l.source === "web") cur.via_chat += 1;
    if (l.source === "portal_inmobiliario") cur.via_portal += 1;
    demandMap.set(slug, cur);
  });
  const propertyDemand = Array.from(demandMap.values()).sort((a, b) => b.mentions - a.mentions).slice(0, 5);

  // Sugerencia de qué destacar en Portal Inmobiliario: las que tienen alta demanda en chat web pero baja en portal
  // Hipótesis: si hay interés en el sitio pero pocas preguntas en ML, vale la pena promoverlas en ML
  const promotionSuggestions = Array.from(demandMap.values())
    .filter((p) => p.via_chat >= 1 && p.via_portal === 0)
    .sort((a, b) => b.via_chat - a.via_chat)
    .slice(0, 3);

  return {
    date: new Date().toLocaleDateString("es-CL", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }),
    totals: {
      new_conversations: leadSummaries.length,
      web_conversations: webCount,
      portal_conversations: portalCount,
      tasaciones: tasacionesCount,
      handoffs_to_whatsapp: handoffs,
    },
    hot_leads: hotLeads,
    warm_leads: warmLeads,
    property_demand: propertyDemand,
    promotion_suggestions: promotionSuggestions,
  };
}

function escapeHtml(s: string | null | undefined): string {
  if (!s) return "";
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderLeadRow(lead: LeadSummary): string {
  const sourceLabel = lead.source === "portal_inmobiliario" ? "Portal Inmobiliario" : "Sitio Web";
  const sourceColor = lead.source === "portal_inmobiliario" ? "#fff3cd" : "#e7f0ff";
  const propertyLink = lead.interested_property_slug
    ? `<a href="https://viacalopropiedades.cl/propiedades/${lead.interested_property_slug}" style="color:#dc2626;text-decoration:none;">Ver propiedad ↗</a>`
    : "";
  const contact = [
    lead.name && `<strong>${escapeHtml(lead.name)}</strong>`,
    lead.email && `<a href="mailto:${escapeHtml(lead.email)}" style="color:#0a0a0a;">${escapeHtml(lead.email)}</a>`,
    lead.phone && `<a href="tel:${escapeHtml(lead.phone)}" style="color:#0a0a0a;">${escapeHtml(lead.phone)}</a>`,
  ].filter(Boolean).join(" · ") || "<em style='color:#888;'>Sin contacto dejado</em>";
  return `
    <tr>
      <td style="padding:14px 12px;border-bottom:1px solid #e5e5e5;vertical-align:top;">
        <div style="display:inline-block;padding:3px 9px;background:${sourceColor};border-radius:999px;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#0a0a0a;">${sourceLabel}</div>
        <div style="font-size:12px;color:#888;margin-top:6px;">Score: <strong style="color:#0a0a0a;">${lead.lead_score}/100</strong> · ${lead.message_count} mensajes</div>
        <div style="margin-top:6px;color:#0a0a0a;font-size:14px;">${contact}</div>
        <div style="margin-top:10px;padding:10px;background:#ffffff;border-left:3px solid #dc2626;font-size:13px;color:#333;font-style:italic;">"${escapeHtml(lead.last_message_from_user)}"</div>
        <div style="margin-top:8px;font-size:11px;color:#888;">Caló respondió: ${escapeHtml(lead.last_message_from_lizzie).slice(0, 160)}…</div>
        ${propertyLink ? `<div style="margin-top:8px;font-size:11px;">${propertyLink}</div>` : ""}
        <div style="margin-top:12px;">
          <a href="${lead.whatsapp_url}" style="display:inline-block;padding:10px 18px;background:#25D366;color:white;text-decoration:none;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;font-weight:500;">Responder por WhatsApp</a>
        </div>
      </td>
    </tr>
  `;
}

function renderPropertyRow(p: PropertyDemand): string {
  const price = p.price_uf ? `UF ${Math.round(p.price_uf).toLocaleString("es-CL")}` : "Consultar";
  return `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;font-size:13px;color:#0a0a0a;">
        <a href="https://viacalopropiedades.cl/propiedades/${p.slug}" style="color:#0a0a0a;text-decoration:none;font-weight:500;">${escapeHtml(p.title)}</a>
        <div style="font-size:11px;color:#888;margin-top:3px;">${escapeHtml(p.commune || "")} · ${price}</div>
      </td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e5e5;text-align:right;font-size:13px;color:#dc2626;font-weight:600;">${p.mentions} consultas</td>
    </tr>
  `;
}

/**
 * Construye el HTML del email con estilo boutique ViaCalo.
 */
export function renderDigestEmail(d: DigestData): { subject: string; html: string; text: string } {
  const totalLeads = d.hot_leads.length + d.warm_leads.length;
  const subject =
    d.hot_leads.length > 0
      ? `🔥 ${d.hot_leads.length} lead${d.hot_leads.length > 1 ? "s" : ""} caliente${d.hot_leads.length > 1 ? "s" : ""} · ${d.totals.new_conversations} conversaciones nuevas`
      : `Resumen ViaCalo · ${d.totals.new_conversations} conversación${d.totals.new_conversations === 1 ? "" : "es"} nueva${d.totals.new_conversations === 1 ? "" : "s"}`;

  const html = `
<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;font-family:Georgia,'Times New Roman',serif;color:#0a0a0a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr><td align="center" style="padding:30px 20px;">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e5e5e5;">
        <tr><td style="background:#0a0a0a;padding:30px 24px;color:#ffffff;text-align:center;">
          <div style="font-family:Georgia,serif;font-size:30px;font-weight:600;letter-spacing:0.15em;">VIA CALÓ</div>
          <div style="font-size:9px;letter-spacing:0.4em;color:#ef4444;text-transform:uppercase;margin-top:4px;">Propiedades · Resumen Diario</div>
          <div style="margin-top:18px;font-size:13px;opacity:0.9;text-transform:capitalize;">${escapeHtml(d.date)}</div>
        </td></tr>

        <tr><td style="padding:24px;">
          <div style="font-size:11px;letter-spacing:0.3em;color:#dc2626;text-transform:uppercase;margin-bottom:8px;">Resumen del día</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="25%" style="text-align:center;padding:14px 6px;background:#ffffff;">
                <div style="font-size:28px;font-family:Georgia,serif;color:#0a0a0a;font-weight:600;">${d.totals.new_conversations}</div>
                <div style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:0.1em;">Conversaciones</div>
              </td>
              <td width="25%" style="text-align:center;padding:14px 6px;background:#ffffff;">
                <div style="font-size:28px;font-family:Georgia,serif;color:#0a0a0a;font-weight:600;">${d.totals.web_conversations}</div>
                <div style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:0.1em;">Sitio Web</div>
              </td>
              <td width="25%" style="text-align:center;padding:14px 6px;background:#ffffff;">
                <div style="font-size:28px;font-family:Georgia,serif;color:#0a0a0a;font-weight:600;">${d.totals.portal_conversations}</div>
                <div style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:0.1em;">Portal</div>
              </td>
              <td width="25%" style="text-align:center;padding:14px 6px;background:#ffffff;">
                <div style="font-size:28px;font-family:Georgia,serif;color:#ef4444;font-weight:600;">${d.totals.tasaciones}</div>
                <div style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:0.1em;">Tasaciones</div>
              </td>
            </tr>
          </table>
        </td></tr>

        ${d.hot_leads.length > 0 ? `
        <tr><td style="padding:0 24px 12px;">
          <div style="font-size:11px;letter-spacing:0.3em;color:#dc2626;text-transform:uppercase;margin-top:18px;margin-bottom:12px;">🔥 Leads calientes · prioridad alta</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${d.hot_leads.slice(0, 10).map(renderLeadRow).join("")}
          </table>
        </td></tr>
        ` : ""}

        ${d.warm_leads.length > 0 ? `
        <tr><td style="padding:0 24px 12px;">
          <div style="font-size:11px;letter-spacing:0.3em;color:#dc2626;text-transform:uppercase;margin-top:18px;margin-bottom:12px;">🟡 Leads tibios · seguimiento</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${d.warm_leads.slice(0, 6).map(renderLeadRow).join("")}
          </table>
        </td></tr>
        ` : ""}

        ${totalLeads === 0 ? `
        <tr><td style="padding:24px;text-align:center;color:#888;font-style:italic;font-size:14px;">
          Sin leads activos en las últimas 24 horas. Caló sigue atenta.
        </td></tr>
        ` : ""}

        ${d.property_demand.length > 0 ? `
        <tr><td style="padding:18px 24px 12px;">
          <div style="font-size:11px;letter-spacing:0.3em;color:#dc2626;text-transform:uppercase;margin-bottom:12px;">Propiedades más consultadas</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${d.property_demand.map(renderPropertyRow).join("")}
          </table>
        </td></tr>
        ` : ""}

        ${d.promotion_suggestions.length > 0 ? `
        <tr><td style="padding:18px 24px 24px;">
          <div style="font-size:11px;letter-spacing:0.3em;color:#dc2626;text-transform:uppercase;margin-bottom:8px;">💡 Sugerencia: destacar en Portal Inmobiliario</div>
          <div style="font-size:12px;color:#888;margin-bottom:12px;">Estas propiedades reciben consultas desde el sitio web pero pocas desde Portal. Considere destacarlas para amplificar exposición:</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${d.promotion_suggestions.map(renderPropertyRow).join("")}
          </table>
        </td></tr>
        ` : ""}

        <tr><td style="background:#0a0a0a;padding:18px 24px;text-align:center;color:#ffffff;font-size:11px;line-height:1.6;">
          Vía Caló Propiedades · Boutique inmobiliaria · Zona Oriente, Santiago<br>
          <a href="https://viacalopropiedades.cl/admin" style="color:#ef4444;text-decoration:none;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;">Ver panel interno →</a>
        </td></tr>
      </table>
      <div style="font-size:10px;color:#888;margin-top:14px;max-width:600px;">
        Reporte generado automáticamente · Caló 🤖 · Powered by IA
      </div>
    </td></tr>
  </table>
</body>
</html>
  `.trim();

  // Versión texto (fallback)
  const text = `VIA CALÓ PROPIEDADES — RESUMEN DIARIO\n${d.date}\n\n` +
    `Conversaciones: ${d.totals.new_conversations} (sitio: ${d.totals.web_conversations}, portal: ${d.totals.portal_conversations})\n` +
    `Tasaciones: ${d.totals.tasaciones}\n` +
    `Leads calientes: ${d.hot_leads.length}\n` +
    `Leads tibios: ${d.warm_leads.length}\n\n` +
    (d.hot_leads.length > 0 ? "LEADS CALIENTES:\n" + d.hot_leads.map((l) => `- [${l.source}] Score ${l.lead_score} · ${l.last_message_from_user.slice(0,80)} · ${l.whatsapp_url}`).join("\n") + "\n\n" : "") +
    `Ver panel: https://viacalopropiedades.cl/admin\n`;

  return { subject, html, text };
}
