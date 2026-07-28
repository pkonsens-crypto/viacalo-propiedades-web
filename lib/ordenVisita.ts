// lib/ordenVisita.ts — Lógica de matching + template email para Órdenes de Visita
import { supabaseAdmin } from "@/lib/supabase";

export type OrdenVisitaFilters = {
  operation?: "sale" | "rent" | null;
  property_type?: string | null;
  commune?: string | null;
  min_price_uf?: number | null;
  max_price_uf?: number | null;
  min_bedrooms?: number | null;
  max_bedrooms?: number | null;
  min_area?: number | null;
  max_area?: number | null;
};

export type MatchedProperty = {
  slug: string;
  title: string;
  commune: string | null;
  neighborhood: string | null;
  operation: string | null;
  property_type: string | null;
  price_uf: number | null;
  price_clp: number | null;
  bedrooms: number | null;
  bathrooms_full: number | null;
  total_area: number | null;
  parking_lots: number | null;
  cover_image: string | null;
  portal_url: string | null;
};

export async function findMatchingProperties(f: OrdenVisitaFilters): Promise<MatchedProperty[]> {
  const sb = supabaseAdmin();
  let q = sb
    .from("properties_public")
    .select("slug, title, commune, neighborhood, operation, property_type, price_uf, price_clp, bedrooms, bathrooms_full, total_area, parking_lots, cover_image, portal_url")
    .order("price_uf", { ascending: true, nullsFirst: false })
    .limit(30);

  if (f.operation) q = q.eq("operation", f.operation);
  if (f.property_type) q = q.eq("property_type", f.property_type);
  if (f.commune) q = q.eq("commune", f.commune);
  if (f.min_price_uf) q = q.gte("price_uf", f.min_price_uf);
  if (f.max_price_uf) q = q.lte("price_uf", f.max_price_uf);
  if (f.min_bedrooms != null) q = q.gte("bedrooms", f.min_bedrooms);
  if (f.max_bedrooms != null) q = q.lte("bedrooms", f.max_bedrooms);
  if (f.min_area) q = q.gte("total_area", f.min_area);
  if (f.max_area) q = q.lte("total_area", f.max_area);

  const { data, error } = await q;
  if (error) { console.error("findMatchingProperties error:", error.message); return []; }
  return (data as MatchedProperty[]) || [];
}

function esc(s: string | null | undefined): string {
  if (!s) return "";
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function compactTitle(t: string): string {
  return t.replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function renderOrdenVisitaEmail(input: {
  client_name: string;
  properties: MatchedProperty[];
  agent_note?: string;
  order_id: string;
}): { subject: string; html: string; text: string } {
  const subject = `Vía Caló · Propiedades seleccionadas para usted (${input.properties.length})`;

  const propRows = input.properties.map((p) => {
    const op = p.operation === "rent" ? "Arriendo" : "Venta";
    const price = p.price_uf ? `UF ${Math.round(p.price_uf).toLocaleString("es-CL")}` : p.price_clp ? `$${Number(p.price_clp).toLocaleString("es-CL")}` : "Consultar";
    return `
      <tr>
        <td style="padding:16px 12px;border-bottom:1px solid #e5e5e5;vertical-align:top;">
          ${p.cover_image ? `<img src="${esc(p.cover_image)}" width="120" height="80" style="display:block;object-fit:cover;border:1px solid #e5e5e5;" />` : ""}
        </td>
        <td style="padding:16px 12px;border-bottom:1px solid #e5e5e5;vertical-align:top;">
          <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#dc2626;margin-bottom:4px;">${op} · ${esc(p.commune || "")}</div>
          <div style="font-size:15px;color:#0a0a0a;font-weight:500;line-height:1.3;">${esc(compactTitle(p.title))}</div>
          <div style="font-size:12px;color:#6b7280;margin-top:6px;">
            ${p.bedrooms != null ? `${p.bedrooms} dorm · ` : ""}
            ${p.bathrooms_full != null ? `${p.bathrooms_full} baños · ` : ""}
            ${p.total_area != null ? `${p.total_area} m²` : ""}
            ${p.parking_lots ? ` · ${p.parking_lots} estac.` : ""}
          </div>
          <div style="font-size:18px;color:#0a0a0a;font-weight:600;margin-top:8px;font-family:Georgia,serif;">${price}</div>
        </td>
        <td style="padding:16px 12px;border-bottom:1px solid #e5e5e5;vertical-align:top;text-align:right;">
          <a href="https://viacalopropiedades.cl/propiedades/${esc(p.slug)}" style="display:inline-block;padding:10px 16px;background:#dc2626;color:#fff;font-size:11px;text-decoration:none;letter-spacing:0.15em;text-transform:uppercase;">Ver ficha</a>
        </td>
      </tr>`;
  }).join("");

  const html = `<!DOCTYPE html><html lang="es-CL"><head><meta charset="utf-8"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;"><tr><td align="center" style="padding:30px 20px;">
<table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;">
<tr><td style="background:#0a0a0a;padding:32px 24px;text-align:center;">
  <div style="font-family:Georgia,serif;font-size:32px;font-weight:600;letter-spacing:0.2em;color:#ffffff;">VIA <span style="color:#dc2626;">•</span> CALÓ</div>
  <div style="font-size:9px;letter-spacing:0.4em;color:#dc2626;text-transform:uppercase;margin-top:6px;">Propiedades</div>
</td></tr>
<tr><td style="padding:32px 24px;">
  <p style="font-size:14px;margin:0 0 12px;">Estimado(a) <strong>${esc(input.client_name)}</strong>,</p>
  <p style="font-size:14px;margin:0 0 20px;line-height:1.6;">Como acordamos, le comparto una selección de propiedades que coinciden con lo que está buscando. Puede revisar la ficha completa de cada una haciendo clic en <em>Ver ficha</em>.</p>
  ${input.agent_note ? `<div style="background:#f5f5f5;padding:14px;border-left:3px solid #dc2626;font-size:13px;margin-bottom:20px;font-style:italic;">${esc(input.agent_note)}</div>` : ""}
  <table width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid #0a0a0a;">${propRows}</table>
  <div style="margin-top:28px;padding:20px;background:#f5f5f5;text-align:center;">
    <div style="font-size:12px;color:#6b7280;margin-bottom:10px;">Para agendar visita o consultar cualquier detalle:</div>
    <a href="https://wa.me/56961564098?text=${encodeURIComponent(`Hola, soy ${input.client_name}. Vi la selección de propiedades que me mandó (orden ${input.order_id}) y quisiera coordinar visita.`)}" style="display:inline-block;padding:12px 20px;background:#25D366;color:#fff;font-size:12px;text-decoration:none;letter-spacing:0.15em;text-transform:uppercase;">💬 Coordinar por WhatsApp</a>
  </div>
</td></tr>
<tr><td style="background:#0a0a0a;padding:20px 24px;text-align:center;color:#ffffff;font-size:11px;line-height:1.6;">
  Vía Caló Propiedades Ltda.<br>
  <a href="mailto:caterina@viacalopropiedades.cl" style="color:#dc2626;text-decoration:none;">caterina@viacalopropiedades.cl</a> · +56 9 6156 4098<br>
  <span style="opacity:0.6;">Orden ${esc(input.order_id)}</span>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = `VIA CALO PROPIEDADES - Seleccion para ${input.client_name}\n\n` +
    input.properties.map((p, i) => `${i + 1}. ${compactTitle(p.title)} - ${p.commune || ""} - ${p.price_uf ? `UF ${p.price_uf}` : "Consultar"} - https://viacalopropiedades.cl/propiedades/${p.slug}`).join("\n") +
    `\n\nOrden: ${input.order_id}\n`;

  return { subject, html, text };
}
