// lib/openai.ts — Cliente OpenAI compartido + helpers boutique
import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  console.warn("OPENAI_API_KEY no está configurado");
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/** Modelo barato y rápido para descripciones y narrativas cortas. */
export const MODEL_CHEAP = "gpt-4o-mini";

/**
 * Reescribe la descripción de una propiedad en tono boutique ViaCalo.
 * Toma la descripción original de MercadoLibre y devuelve una versión refinada.
 */
export async function rewriteBoutiqueDescription(input: {
  title: string;
  commune: string | null;
  property_type: string | null;
  operation: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  total_area: number | null;
  original: string;
}): Promise<string> {
  const operationLabel = input.operation === "rent" ? "arriendo" : "venta";

  const prompt = `Sos copywriter de Vía Caló Propiedades, una inmobiliaria boutique en Zona Oriente de Santiago, Chile. Tu tono es refinado, sobrio, sin sensacionalismo, con un toque elegante. Hablás de "usted". Nunca usás emojis ni mayúsculas gritando.

Propiedad:
- Tipo: ${input.property_type || "propiedad"}
- Operación: ${operationLabel}
- Comuna: ${input.commune || "Zona Oriente"}
- Dormitorios: ${input.bedrooms ?? "-"}
- Baños: ${input.bathrooms ?? "-"}
- Superficie: ${input.total_area ? `${input.total_area} m²` : "-"}

Descripción original del vendedor (puede tener errores de redacción, emojis, mayúsculas, jerga del Portal Inmobiliario):
"""
${input.original.slice(0, 2000)}
"""

Reescribí la descripción en español de Chile con las siguientes reglas:
1. Máximo 4 párrafos cortos, 600 caracteres total.
2. Estructura: (1) ubicación y contexto del barrio, (2) características destacadas del interior, (3) detalles que aportan valor (vista, amenities, condición), (4) cierre invitando a conocer la propiedad.
3. Nunca uses emojis, asteriscos, viñetas ni mayúsculas innecesarias.
4. Eliminá repeticiones, datos contradictorios y errores.
5. No inventes datos que no estén en la descripción original o en los datos de la propiedad.
6. No incluyas precio, contactos, ni instrucciones de visita.
7. No uses frases hechas tipo "imperdible", "oportunidad única", "no dejes pasar".

Respondé solamente con el texto reescrito, sin encabezados ni explicaciones.`;

  const response = await openai.chat.completions.create({
    model: MODEL_CHEAP,
    messages: [
      { role: "system", content: "Eres un copywriter inmobiliario boutique para mercado chileno." },
      { role: "user", content: prompt },
    ],
    temperature: 0.6,
    max_tokens: 500,
  });

  return response.choices[0]?.message?.content?.trim() ?? "";
}

/**
 * Genera una narrativa de tasación express a partir de comparables.
 */
export async function generateAppraisalNarrative(input: {
  address: string;
  commune: string;
  property_type: string;
  total_area: number;
  useful_area?: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  year_built?: number;
  has_garden?: boolean;
  has_quincho?: boolean;
  has_pool?: boolean;
  estimated_min_uf: number;
  estimated_max_uf: number;
  comparables: Array<{
    title: string;
    commune: string;
    total_area: number;
    bedrooms: number;
    price_uf: number;
    price_per_m2: number;
  }>;
}): Promise<string> {
  const compsText = input.comparables
    .map(
      (c, i) =>
        `${i + 1}. ${c.commune} · ${c.total_area} m² · ${c.bedrooms} dorm · UF ${c.price_uf.toFixed(0)} (UF ${c.price_per_m2.toFixed(1)}/m²)`,
    )
    .join("\n");

  const prompt = `Sos analista de Vía Caló Propiedades, inmobiliaria boutique en Zona Oriente de Santiago. Estás preparando una estimación de valor de mercado (no es tasación legal). Tu tono es profesional, mesurado, sin promesas.

Propiedad evaluada:
- Dirección: ${input.address}
- Comuna: ${input.commune}
- Tipo: ${input.property_type}
- Superficie total: ${input.total_area} m²
${input.useful_area ? `- Superficie útil: ${input.useful_area} m²` : ""}
- Dormitorios: ${input.bedrooms}
- Baños: ${input.bathrooms}
- Estacionamientos: ${input.parking}
${input.year_built ? `- Año construcción: ${input.year_built} (${new Date().getFullYear() - input.year_built} años de antigüedad)` : ""}
${input.has_garden ? "- Cuenta con jardín" : ""}
${input.has_quincho ? "- Cuenta con quincho" : ""}
${input.has_pool ? "- Cuenta con piscina" : ""}

Rango estimado de valor: UF ${input.estimated_min_uf.toFixed(0)} – UF ${input.estimated_max_uf.toFixed(0)}

Comparables (propiedades similares activas en el mercado actual):
${compsText || "Sin comparables disponibles en este momento."}

Redactá un informe corto en español de Chile con esta estructura, máximo 350 palabras:

1. Resumen ejecutivo (2-3 oraciones): qué se evaluó y rango estimado.
2. Análisis de comparables: por qué este rango y qué características los ubican ahí. Mencioná los m² por UF promedio.
3. Factores que pueden subir el valor (3 ítems concretos en función de los datos).
4. Factores que pueden bajar el valor (3 ítems concretos).
5. Recomendación profesional final (1-2 oraciones) invitando a conversar con el equipo ViaCalo para refinar la estimación.

Tono sobrio, sin emojis, sin negritas, párrafos cortos. No incluyas títulos numerados, escribilo como un informe corrido.

Cierre con esta línea exacta:
"Esta es una estimación de valor de mercado generada con datos públicos al ${new Date().toLocaleDateString("es-CL", { day: "2-digit", month: "long", year: "numeric" })}. No constituye tasación legal."`;

  const response = await openai.chat.completions.create({
    model: MODEL_CHEAP,
    messages: [
      { role: "system", content: "Eres analista inmobiliario boutique para mercado chileno." },
      { role: "user", content: prompt },
    ],
    temperature: 0.4,
    max_tokens: 700,
  });

  return response.choices[0]?.message?.content?.trim() ?? "";
}
