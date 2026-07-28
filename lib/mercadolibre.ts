// lib/mercadolibre.ts — v2 con raw_attributes
import { supabaseAdmin } from "./supabase";
import { pickFirst } from "./utils";

const ML_API = "https://api.mercadolibre.com";
const ML_AUTH = "https://auth.mercadolibre.cl";

export function getAuthUrl(): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.ML_APP_ID!,
    redirect_uri: process.env.ML_REDIRECT_URI!,
  });
  return `${ML_AUTH}/authorization?${params}`;
}

export async function exchangeCodeForTokens(code: string) {
  const res = await fetch(`${ML_API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.ML_APP_ID!,
      client_secret: process.env.ML_CLIENT_SECRET!,
      code,
      redirect_uri: process.env.ML_REDIRECT_URI!,
    }),
  });
  if (!res.ok) throw new Error(`ML token exchange failed (${res.status}): ${await res.text()}`);
  return res.json() as Promise<{
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
    scope: string;
    user_id: number;
  }>;
}

export async function refreshAccessToken(): Promise<{ access_token: string; seller_id: string }> {
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("integrations").select("refresh_token, user_id_external").eq("provider", "mercadolibre").single();
  if (error) throw new Error(`Supabase integrations read failed: ${error.message}`);
  if (!data?.refresh_token) throw new Error("No hay refresh_token guardado. Visitar /api/auth/ml/start para autorizar primero.");

  const res = await fetch(`${ML_API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.ML_APP_ID!,
      client_secret: process.env.ML_CLIENT_SECRET!,
      refresh_token: data.refresh_token,
    }),
  });
  if (!res.ok) throw new Error(`ML refresh failed (${res.status}): ${await res.text()}`);
  const tokens = await res.json();
  await sb.from("integrations").update({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
  }).eq("provider", "mercadolibre");
  return { access_token: tokens.access_token, seller_id: data.user_id_external! };
}

export async function listSellerItemIds(token: string, sellerId: string): Promise<string[]> {
  const ids: string[] = [];
  let offset = 0;
  const limit = 50;
  while (true) {
    const url = `${ML_API}/users/${sellerId}/items/search?status=active&limit=${limit}&offset=${offset}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`listSellerItems failed (${res.status}): ${await res.text()}`);
    const data = (await res.json()) as { results: string[]; paging?: { total: number } };
    ids.push(...data.results);
    if (data.results.length < limit) break;
    offset += limit;
    if (offset > 1000) break;
  }
  return ids;
}

export async function getItemDetail(itemId: string, token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const [itemRes, descRes] = await Promise.all([
    fetch(`${ML_API}/items/${itemId}`, { headers }),
    fetch(`${ML_API}/items/${itemId}/description`, { headers }),
  ]);
  if (!itemRes.ok) throw new Error(`getItem ${itemId} failed (${itemRes.status})`);
  const item = await itemRes.json();
  const desc = descRes.ok ? await descRes.json() : { plain_text: "" };
  return { item, desc };
}

function attrMap(item: any): Record<string, string> {
  return Object.fromEntries((item.attributes || []).map((a: any) => [a.id, a.value_name ?? a.value_id ?? ""]));
}

function rawAttributesMap(item: any): Record<string, { name: string; value: string; value_id: string | null }> {
  const out: Record<string, { name: string; value: string; value_id: string | null }> = {};
  (item.attributes || []).forEach((a: any) => {
    if (a.value_name || a.value_id) {
      out[a.id] = { name: a.name ?? a.id, value: a.value_name ?? String(a.value_id), value_id: a.value_id ?? null };
    }
  });
  return out;
}

function parseInt0(v: string | undefined | null): number | null {
  if (!v) return null;
  const n = parseInt(String(v).replace(/\D/g, ""), 10);
  return isNaN(n) ? null : n;
}

function parseFloat0(v: string | undefined | null): number | null {
  if (!v) return null;
  const n = parseFloat(String(v).replace(/[^\d.-]/g, ""));
  return isNaN(n) ? null : n;
}

export function mapItemToProperty(item: any, desc: any) {
  const attrs = attrMap(item);
  const raw = rawAttributesMap(item);

  const opRaw = (attrs.OPERATION || attrs.OPERATION_SUBTYPE || "").toLowerCase();
  let operation: string | null = null;
  if (opRaw.includes("venta") || opRaw.includes("sale")) operation = "sale";
  else if (opRaw.includes("arriendo") || opRaw.includes("rent") || opRaw.includes("alquiler")) operation = "rent";

  const typeRaw = (attrs.PROPERTY_TYPE || "").toLowerCase();
  let property_type: string | null = null;
  if (typeRaw.includes("dep") || typeRaw.includes("apart")) property_type = "apartment";
  else if (typeRaw.includes("casa") || typeRaw.includes("house")) property_type = "house";
  else if (typeRaw.includes("oficina") || typeRaw.includes("office")) property_type = "office";
  else if (typeRaw.includes("terr") || typeRaw.includes("land") || typeRaw.includes("sitio")) property_type = "land";
  else property_type = typeRaw || null;

  const videos: { id: string; url: string }[] = [];
  if (item.video_id) videos.push({ id: item.video_id, url: `https://www.youtube.com/embed/${item.video_id}` });

  return {
    external_id: String(item.id),
    source: "portal_inmobiliario",
    status: item.status === "active" ? "active" : "paused",
    operation,
    property_type,
    title: item.title ?? "Propiedad sin título",
    description_original: desc?.plain_text ?? "",
    price_uf: item.currency_id === "CLF" ? Number(item.price) : null,
    price_clp: item.currency_id === "CLP" ? Number(item.price) : null,
    currency: item.currency_id ?? null,
    expenses_clp: parseInt0(attrs.MAINTENANCE_FEE) ?? null,
    bedrooms: parseInt0(pickFirst(attrs.BEDROOMS, attrs.ROOMS)),
    bathrooms_full: parseInt0(attrs.FULL_BATHROOMS),
    bathrooms_half: parseInt0(attrs.HALF_BATHROOMS),
    total_area: parseFloat0(attrs.TOTAL_AREA),
    covered_area: parseFloat0(attrs.COVERED_AREA),
    parking_lots: parseInt0(attrs.PARKING_LOTS) ?? 0,
    has_storage: attrs.HAS_STORAGE === "Sí" || attrs.HAS_STORAGE === "yes",
    has_balcony: attrs.HAS_BALCONY === "Sí",
    has_terrace: attrs.HAS_TERRACE === "Sí",
    construction_year: parseInt0(attrs.CONSTRUCTION_YEAR),
    orientation: attrs.ORIENTATION || null,
    floor: parseInt0(attrs.PROPERTY_LOCATION_FLOOR ?? attrs.FLOOR),
    commune: pickFirst(attrs.MUNICIPALITY, item.location?.city?.name) ?? null,
    neighborhood: pickFirst(attrs.NEIGHBORHOOD, item.location?.neighborhood?.name) ?? null,
    address: item.location?.address_line ?? null,
    latitude: item.geolocation?.latitude ?? null,
    longitude: item.geolocation?.longitude ?? null,
    portal_url: item.permalink ?? null,
    published_at: item.date_created ?? null,
    raw_attributes: raw,
    videos,
    virtual_tour_url: attrs.VIRTUAL_TOUR_URL || null,
  };
}

// ============================================
// MERCADOLIBRE QUESTIONS API
// (Las preguntas/mensajes que hacen los compradores en Portal Inmobiliario)
// ============================================

export type MLQuestion = {
  id: number;
  date_created: string;
  item_id: string;
  seller_id: number;
  status: "UNANSWERED" | "ANSWERED" | "CLOSED_UNANSWERED" | "UNDER_REVIEW";
  text: string;
  from: { id: number; answered_questions?: number };
  answer?: { text: string; date_created: string; status: string } | null;
};

export async function getQuestionDetail(questionId: string | number, token: string): Promise<MLQuestion> {
  const res = await fetch(`${ML_API}/questions/${questionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`getQuestion ${questionId} failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

export async function answerQuestion(questionId: string | number, text: string, token: string): Promise<any> {
  // ML acepta máximo 2000 caracteres por respuesta
  const trimmed = text.slice(0, 1900);
  const res = await fetch(`${ML_API}/answers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question_id: Number(questionId),
      text: trimmed,
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`answerQuestion ${questionId} failed (${res.status}): ${body}`);
  }
  try { return JSON.parse(body); } catch { return { ok: true, raw: body }; }
}

export function extractImageUrls(item: any): string[] {
  const pictures = item.pictures || [];
  return pictures.map((p: any) => p.secure_url || p.url).filter(Boolean).slice(0, 25);
}
