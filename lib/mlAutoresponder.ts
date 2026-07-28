// lib/mlAutoresponder.ts — Respondedor IA para preguntas de Portal Inmobiliario
import { supabaseAdmin } from "@/lib/supabase";
import { openai, MODEL_CHEAP } from "@/lib/openai";
import { refreshAccessToken, getQuestionDetail, answerQuestion } from "@/lib/mercadolibre";
import { loadPropertyCatalog, formatCatalogForPrompt } from "@/lib/chatContext";

/**
 * Genera el system prompt específico para responder preguntas en Portal Inmobiliario.
 * El tono es más directo que el chat del sitio: el comprador en ML quiere DATOS rápidos.
 */
function buildSystemPrompt(catalogText: string, propertyContext: string | null): string {
  return `Eres "Caló", asistente de Vía Caló Propiedades. Estás respondiendo una pregunta de un potencial comprador o arrendatario en Portal Inmobiliario / MercadoLibre.

REGLAS DE PORTAL INMOBILIARIO
- Respuestas BREVES: máximo 3 oraciones cortas, idealmente 1-2.
- Sin saludo formal extenso. Empieza directo respondiendo lo que preguntan.
- Español de Chile, sobrio, cordial.
- Sin emojis.
- Termina SIEMPRE con: "Para coordinar visita escríbanos al +56 9 6156 4098 (WhatsApp)."
- Por requisito de Portal Inmobiliario, incluí también: "Confirmamos los detalles definitivos en persona."

QUÉ PUEDES HACER
- Confirmar precio, dimensiones, dormitorios, baños, ubicación, año, estacionamientos, gastos comunes.
- Confirmar disponibilidad ("la propiedad está disponible").
- Recomendar tipos de financiamiento generales (no específicos).
- Sugerir agendar visita.

QUÉ NO HACES
- No comprometés precio definitivo, descuentos ni condiciones especiales.
- No respondés preguntas legales/tributarias específicas.
- No inventás datos que no estén en la ficha de la propiedad.
- No mencionás propiedades de la competencia.
- Si la pregunta es muy específica o requiere confirmación humana, derivás al WhatsApp.

INFORMACIÓN DE LA PROPIEDAD ESPECÍFICA QUE PREGUNTAN (ficha completa):
${propertyContext || "No identificada — usá el catálogo general."}

CATÁLOGO COMPLETO VIA CALÓ (por si preguntan por otras opciones):
${catalogText}`;
}

async function findPropertyByExternalId(externalId: string) {
  const sb = supabaseAdmin();
  const { data } = await sb
    .from("properties_public")
    .select("slug, title, commune, neighborhood, property_type, operation, price_uf, price_clp, bedrooms, bathrooms_full, total_area, parking_lots, construction_year, expenses_clp, address")
    .eq("external_id", externalId)
    .maybeSingle();
  return data;
}

function formatPropertyContext(p: any): string {
  if (!p) return "Propiedad no encontrada en el catálogo ViaCalo.";
  const op = p.operation === "rent" ? "Arriendo" : "Venta";
  const price = p.price_uf
    ? `UF ${Math.round(p.price_uf).toLocaleString("es-CL")}`
    : p.price_clp
      ? `$${Number(p.price_clp).toLocaleString("es-CL")}`
      : "consultar";
  return [
    `- Slug ViaCalo: ${p.slug}`,
    `- Título: ${p.title}`,
    `- Operación: ${op}`,
    `- Precio: ${price}`,
    `- Comuna: ${p.commune || "Zona Oriente"}`,
    p.neighborhood ? `- Barrio: ${p.neighborhood}` : null,
    p.address ? `- Dirección: ${p.address}` : null,
    p.bedrooms != null ? `- Dormitorios: ${p.bedrooms}` : null,
    p.bathrooms_full != null ? `- Baños: ${p.bathrooms_full}` : null,
    p.total_area != null ? `- Superficie total: ${p.total_area} m²` : null,
    p.parking_lots != null && p.parking_lots > 0 ? `- Estacionamientos: ${p.parking_lots}` : null,
    p.construction_year ? `- Año construcción: ${p.construction_year}` : null,
    p.expenses_clp ? `- Gastos comunes: $${Number(p.expenses_clp).toLocaleString("es-CL")} CLP` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Maneja una notificación de pregunta de ML.
 * 1. Obtiene la pregunta
 * 2. Si está UNANSWERED, busca la propiedad asociada
 * 3. Genera respuesta con OpenAI
 * 4. Postea la respuesta en ML
 * 5. Registra el lead en chat_leads (source='portal_inmobiliario')
 */
export async function handleMLQuestionNotification(opts: {
  resource: string;   // e.g. "/questions/12345"
  user_id: number;
  topic: string;
}) {
  const sb = supabaseAdmin();

  // Extraer question_id del resource
  const match = opts.resource.match(/\/questions\/(\d+)/);
  if (!match) {
    console.warn("ML webhook: resource sin question_id", opts.resource);
    return { ok: false, skipped: "no_question_id" };
  }
  const questionId = match[1];

  // Refrescar token
  const { access_token } = await refreshAccessToken();

  // Obtener detalle de la pregunta
  const q = await getQuestionDetail(questionId, access_token);

  // Si no está pendiente, no hacemos nada
  if (q.status !== "UNANSWERED") {
    return { ok: true, skipped: `status_${q.status}` };
  }

  // Buscar propiedad
  const property = await findPropertyByExternalId(q.item_id);
  const propertyContext = formatPropertyContext(property);

  // Catálogo general (para responder preguntas tipo "tienen algo más chico?")
  const catalog = await loadPropertyCatalog();
  const catalogText = formatCatalogForPrompt(catalog);

  // Generar respuesta con OpenAI
  const systemPrompt = buildSystemPrompt(catalogText, propertyContext);
  const completion = await openai.chat.completions.create({
    model: MODEL_CHEAP,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: q.text },
    ],
    temperature: 0.4,
    max_tokens: 250,
  });
  const answerText = completion.choices[0]?.message?.content?.trim() || "";

  if (!answerText) {
    return { ok: false, skipped: "empty_response" };
  }

  // Postear respuesta en ML
  await answerQuestion(questionId, answerText, access_token);

  // Guardar como lead
  await sb.from("chat_leads").upsert(
    {
      session_id: `ml_q_${questionId}`,
      source: "portal_inmobiliario",
      messages: [
        { role: "user", content: q.text },
        { role: "assistant", content: answerText },
      ],
      interested_property_slug: property?.slug || null,
      ml_user_id: String(q.from?.id || ""),
      ml_item_id: q.item_id,
      lead_score: 30,
      status: "answered",
      source_path: `/items/${q.item_id}`,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "session_id" },
  );

  return {
    ok: true,
    question_id: questionId,
    item_id: q.item_id,
    answered: true,
    answer_chars: answerText.length,
  };
}
