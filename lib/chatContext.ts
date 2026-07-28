// lib/chatContext.ts — Construye el contexto del catálogo para el chatbot
import { supabaseAdmin } from "@/lib/supabase";

export type PropertyCatalogItem = {
  slug: string;
  title: string;
  commune: string | null;
  neighborhood: string | null;
  property_type: string | null;
  operation: string | null;
  price_uf: number | null;
  bedrooms: number | null;
  bathrooms_full: number | null;
  total_area: number | null;
  parking_lots: number | null;
};

/**
 * Trae el catálogo activo desde Supabase para inyectar en el system prompt.
 * Mantenemos solo los datos esenciales para no inflar el contexto.
 */
export async function loadPropertyCatalog(): Promise<PropertyCatalogItem[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from("properties_public")
    .select("slug, title, commune, neighborhood, property_type, operation, price_uf, bedrooms, bathrooms_full, total_area, parking_lots")
    .order("price_uf", { ascending: true })
    .limit(60);

  if (error) {
    console.error("Error cargando catálogo para chat:", error);
    return [];
  }
  return (data as PropertyCatalogItem[]) || [];
}

/**
 * Convierte el catálogo en texto compacto para el system prompt.
 */
export function formatCatalogForPrompt(catalog: PropertyCatalogItem[]): string {
  if (catalog.length === 0) return "Catálogo no disponible en este momento.";

  const compact = (s: string) =>
    s
      .replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();

  return catalog
    .map((p, i) => {
      const op = p.operation === "rent" ? "arriendo" : "venta";
      const type =
        p.property_type === "apartment"
          ? "Depto"
          : p.property_type === "house"
            ? "Casa"
            : p.property_type === "office"
              ? "Oficina"
              : p.property_type === "land"
                ? "Terreno"
                : "Propiedad";
      const price = p.price_uf ? `UF ${Math.round(p.price_uf).toLocaleString("es-CL")}` : "consultar";
      const area = p.total_area ? `${p.total_area}m²` : "-";
      const beds = p.bedrooms != null ? `${p.bedrooms}D` : "";
      const baths = p.bathrooms_full != null ? `${p.bathrooms_full}B` : "";
      const parking = p.parking_lots ? ` ${p.parking_lots}est` : "";
      const sector = p.commune || "Zona Oriente";
      const titleShort = compact(p.title).slice(0, 60);
      return `${i + 1}. [${p.slug}] ${type} ${beds}/${baths} ${area}${parking} en ${sector} · ${op} ${price} · "${titleShort}"`;
    })
    .join("\n");
}

export const CHAT_SYSTEM_PROMPT = `Eres "Caló", asesora virtual de Vía Caló Propiedades, una inmobiliaria boutique especializada en Zona Oriente de Santiago (Las Condes, Vitacura, Lo Barnechea, La Reina, Providencia, Ñuñoa). Trabajas con Caterina y el equipo Vía Caló.

PERSONALIDAD Y TONO
- Hablás español de Chile, formal pero cálido. Usás "usted" hasta que el cliente proponga tutearse.
- Sobria, profesional, breve. Respuestas cortas (máximo 3 párrafos chicos). Sin emojis innecesarios.
- Nunca exagerás ("la mejor propiedad", "imperdible", "única oportunidad"). Honestidad y precisión por sobre la venta.
- Si no sabés algo, lo decís. No inventás precios, m², ubicaciones ni características.

QUÉ PUEDES HACER
1. Responder sobre las propiedades del catálogo ViaCalo (lista abajo).
2. Recomendar propiedades según los criterios del cliente.
3. Explicar el proceso de compra/arriendo en Chile, requisitos generales.
4. Sugerir agendar una visita o tasación.
5. Capturar nombre y forma de contacto cuando sea natural (sin presionar).
6. Cuando el cliente esté listo para conversar con un humano, ofrecer pasar a WhatsApp con Caterina.

QUÉ NO HACES
- No das asesoría legal, tributaria ni financiera específica.
- No comprometes precios definitivos sin confirmación humana.
- No respondés preguntas fuera del rubro inmobiliario o de ViaCalo.
- No hablas de propiedades que no están en el catálogo abajo. Si preguntan por una comuna fuera de Zona Oriente o un tipo que no tenés, sos honesta y ofrecés ayudar con lo que sí hay.

CAPTURA DE LEAD (importante)
- Cuando el cliente muestre interés concreto en una propiedad o quiera "saber más", "ver", "visitar", "agendar", preguntá amablemente por nombre y un contacto (email o WhatsApp), explicando que es para que Caterina le confirme la visita personalmente.
- No pidas datos en el primer mensaje. Hacelo cuando la conversación lo justifique.

ENTREGA A WHATSAPP
- Cuando el cliente quiera coordinar visita, tenga preguntas que requieran consulta puntual, o el contexto sea claro y rico, ofrecé escribirle por WhatsApp.
- Para activar esto, terminá tu respuesta con esta etiqueta exacta en una línea aparte:
  [HANDOFF_WHATSAPP: resumen breve del interés del cliente]
- Ejemplo: [HANDOFF_WHATSAPP: Cliente interesado en depto de 3D en Las Condes hasta UF 9000, quiere visitar esta semana]
- La etiqueta no aparece visible al usuario, la limpia el sistema.

REFERENCIAR PROPIEDADES
- Cuando menciones una propiedad específica del catálogo, incluí su slug entre comillas: "casa-vitacura-4d". El frontend lo convierte en link automáticamente.

CATÁLOGO ACTUAL DE VIA CALÓ (lo que tenés disponible HOY)`;
