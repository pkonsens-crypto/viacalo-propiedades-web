// app/propiedades/[slug]/page.tsx — Detalle COMPLETO con título compacto, atributos colapsables y lightbox
import { notFound } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";
import { formatUf, formatClp } from "@/lib/utils";
import type { Metadata } from "next";
import Lightbox from "@/components/Lightbox";
import CollapsibleSection from "@/components/CollapsibleSection";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await supabasePublic.from("properties_public").select("title, description_ai, description_original, cover_image, commune").eq("slug", slug).maybeSingle();
  if (!data) return {};
  const desc = (data.description_ai || data.description_original || "").slice(0, 160);
  return { title: data.title, description: desc, openGraph: { title: data.title, description: desc, images: data.cover_image ? [data.cover_image] : [], locale: "es_CL", type: "website" } };
}

type RawAttr = { name: string; value: string; value_id: string | null };

const ATTR_GROUPS: Record<string, string[]> = {
  "Ambientes": ["ROOMS", "BEDROOMS", "FULL_BATHROOMS", "HALF_BATHROOMS", "PARKING_LOTS"],
  "Superficies": ["TOTAL_AREA", "COVERED_AREA", "BEDROOM_AREA", "BATHROOM_AREA", "LOT_AREA"],
  "Características de la propiedad": ["CONSTRUCTION_YEAR", "PROPERTY_AGE", "ORIENTATION", "FLOORS", "PROPERTY_LOCATION_FLOOR", "TOTAL_FLOORS_IN_BUILDING"],
  "Equipamiento": ["HAS_STORAGE", "HAS_BALCONY", "HAS_TERRACE", "HAS_GARDEN", "HAS_SWIMMING_POOL", "HAS_GYM", "HAS_LAUNDRY_ROOM", "HAS_PLAYROOM", "HAS_QUINCHO", "HAS_ROOF_GARDEN", "HAS_INTERNET", "FURNISHED", "INDOOR_BARBECUE"],
  "Servicios": ["WATER_HEATER", "HEATING", "COOKING_FUEL", "ELECTRIC_INSTALATION", "WATER_INSTALATION", "SEWAGE_TYPE", "GAS_TYPE"],
  "Seguridad": ["HAS_SECURITY", "SECURITY_24H", "HAS_INTERCOM", "HAS_CCTV", "GATED_COMMUNITY"],
  "Condiciones": ["MAINTENANCE_FEE", "EXPENSES", "PROPERTY_VALUE_IN_UF", "POSSESSION", "DELIVERY_DATE"],
  "Cercanías": ["NEAR_TO_PUBLIC_TRANSPORTATION", "NEAR_TO_SCHOOL", "NEAR_TO_SHOPPING_CENTER"],
};

function attrLabel(key: string, raw: Record<string, RawAttr>): string {
  return raw[key]?.name || key.toLowerCase().replace(/_/g, " ");
}

function attrValue(key: string, raw: Record<string, RawAttr>): string | null {
  const v = raw[key]?.value;
  if (!v || v === "0" || v === "No") return null;
  if (v === "Sí" || v === "Yes") return "Sí";
  return v;
}

// Comprime títulos demasiado largos
function compactTitle(title: string): string {
  if (!title) return "";
  // Quitar palabras genéricas repetitivas tipo "Departamento En Venta En" si vienen + truncar a 80
  const clean = title
    .replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > 90 ? clean.slice(0, 87) + "..." : clean;
}

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: p } = await supabasePublic.from("properties_public").select("*").eq("slug", slug).maybeSingle();
  if (!p) notFound();

  const isRent = p.operation === "rent";
  const images = (p.images as string[] | null) ?? [];
  const videos = (p.videos as { id: string; url: string }[] | null) ?? [];
  const rawAttrs = (p.raw_attributes as Record<string, RawAttr> | null) ?? {};
  const description = p.description_ai || p.description_original || "";

  const groupsWithData = Object.entries(ATTR_GROUPS)
    .map(([groupName, keys]) => ({
      groupName,
      items: keys.map((key) => ({ key, label: attrLabel(key, rawAttrs), value: attrValue(key, rawAttrs) })).filter((i) => i.value !== null),
    }))
    .filter((g) => g.items.length > 0);

  const usedKeys = new Set(Object.values(ATTR_GROUPS).flat());
  const extraAttrs = Object.entries(rawAttrs)
    .filter(([k, v]) => !usedKeys.has(k) && v.value && v.value !== "0" && v.value !== "No")
    .map(([k, v]) => ({ label: v.name, value: v.value }))
    .slice(0, 25);

  const compactedTitle = compactTitle(p.title);
  const waMsg = encodeURIComponent(`Hola, me interesa la propiedad ${compactedTitle} (${p.slug})`);

  return (
    <div className="bg-[#ffffff] pb-16">
      <div className="max-w-[1240px] mx-auto px-4 md:px-8 pt-8 md:pt-12 pb-4">
        {p.commune && (
          <div className="text-[#dc2626] uppercase tracking-widest text-[11px] mb-2">
            {p.commune}
            {p.neighborhood && p.neighborhood !== p.commune && (
              <span className="text-gray-400"> · {p.neighborhood}</span>
            )}
          </div>
        )}
        <h1 className="font-serif text-2xl md:text-3xl text-[#0a0a0a] mb-2 leading-tight line-clamp-2">
          {compactedTitle}
        </h1>
        <p className="text-gray-500 text-sm">
          {isRent ? "En arriendo" : "En venta"}
          {p.property_type && ` · ${p.property_type === "apartment" ? "Departamento" : p.property_type === "house" ? "Casa" : p.property_type === "office" ? "Oficina" : p.property_type === "land" ? "Terreno" : p.property_type}`}
        </p>
      </div>

      {/* Galería con lightbox */}
      {images.length > 0 && (
        <div className="max-w-[1240px] mx-auto px-4 md:px-8 mb-8">
          <Lightbox images={images} title={compactedTitle} />
        </div>
      )}

      <div className="max-w-[1240px] mx-auto px-4 md:px-8 grid md:grid-cols-[1fr_360px] gap-8 md:gap-12">
        <div>
          {/* Highlights */}
          <section className="bg-white border border-[#e5e5e5] p-5 mb-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            {p.bedrooms != null && <Highlight label="Dormitorios" value={p.bedrooms} icon="🛏️" />}
            {p.bathrooms_full != null && <Highlight label="Baños" value={p.bathrooms_full} icon="🛁" />}
            {p.total_area != null && <Highlight label="m² totales" value={p.total_area} icon="📐" />}
            {p.parking_lots != null && p.parking_lots > 0 && <Highlight label="Estacionamientos" value={p.parking_lots} icon="🚗" />}
          </section>

          {/* Descripción colapsable */}
          {description && (
            <CollapsibleSection title="Sobre esta propiedad" defaultOpen>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line text-sm">{description}</p>
            </CollapsibleSection>
          )}

          {/* TODOS los atributos en UN solo desplegable */}
          {(groupsWithData.length > 0 || extraAttrs.length > 0) && (
            <CollapsibleSection title="Características completas">
              {groupsWithData.map((g) => (
                <div key={g.groupName} className="mb-6 last:mb-2">
                  <h4 className="text-[11px] tracking-[0.25em] uppercase text-[#dc2626] font-medium mb-2 border-b border-[#e5e5e5] pb-1">
                    {g.groupName}
                  </h4>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-0">
                    {g.items.map((i) => (
                      <div key={i.key} className="flex justify-between py-1.5 border-b border-[#e5e5e5]/40 text-sm">
                        <dt className="text-gray-600 capitalize">{i.label}</dt>
                        <dd className="text-[#0a0a0a] font-medium text-right">{i.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
              {extraAttrs.length > 0 && (
                <div className="mb-2">
                  <h4 className="text-[11px] tracking-[0.25em] uppercase text-[#dc2626] font-medium mb-2 border-b border-[#e5e5e5] pb-1">
                    Otra información
                  </h4>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-0">
                    {extraAttrs.map((a, i) => (
                      <div key={i} className="flex justify-between py-1.5 border-b border-[#e5e5e5]/40 text-sm">
                        <dt className="text-gray-600 capitalize">{a.label}</dt>
                        <dd className="text-[#0a0a0a] font-medium text-right">{a.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </CollapsibleSection>
          )}

          {p.latitude && p.longitude && (
            <CollapsibleSection title="Ubicación">
              {p.address && <p className="text-sm text-gray-700 mb-3">{p.address}</p>}
              <div className="relative h-[300px] md:h-[400px] bg-gray-200">
                <iframe
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${(p.longitude as number) - 0.005},${(p.latitude as number) - 0.003},${(p.longitude as number) + 0.005},${(p.latitude as number) + 0.003}&layer=mapnik&marker=${p.latitude},${p.longitude}`}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            </CollapsibleSection>
          )}

          {videos.length > 0 && (
            <CollapsibleSection title="Video">
              {videos.map((v) => (
                <div key={v.id} className="aspect-video mb-3">
                  <iframe src={v.url} className="w-full h-full" allowFullScreen />
                </div>
              ))}
            </CollapsibleSection>
          )}
        </div>

        {/* Sidebar — solo WhatsApp */}
        <aside className="bg-[#0a0a0a] text-[#ffffff] p-6 md:p-8 h-fit md:sticky md:top-32">
          <div className="text-xs tracking-widest text-[#ef4444] uppercase mb-2">Precio</div>
          <div className="font-serif text-3xl md:text-4xl mb-1">
            {p.price_uf ? `UF ${formatUf(p.price_uf)}` : p.price_clp ? `$${(p.price_clp as number).toLocaleString("es-CL")}` : "A consultar"}
            {isRent && <span className="text-base font-light opacity-80"> / mes</span>}
          </div>
          {p.price_uf && <div className="text-xs opacity-70 mb-6">≈ ${formatClp(p.price_uf)} CLP{isRent ? " / mes" : ""}</div>}
          {p.expenses_clp != null && p.expenses_clp > 0 && (
            <div className="text-xs opacity-80 mb-6 pb-6 border-b border-white/10">
              Gastos comunes: ${(p.expenses_clp as number).toLocaleString("es-CL")}
            </div>
          )}
          <a
            href={`https://wa.me/56961564098?text=${waMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-[#25D366] text-white text-center py-4 tracking-wider text-sm uppercase font-medium hover:bg-[#128c7e] transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.030-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884"/>
            </svg>
            WhatsApp ahora
          </a>
          <div className="text-[11px] text-center opacity-60 mt-3">+56 9 6156 4098 · Respuesta &lt; 60 seg</div>
          {p.portal_url && (
            <a href={p.portal_url as string} target="_blank" rel="noopener noreferrer" className="block text-center text-xs opacity-60 mt-6 hover:opacity-100">
              Ver también en Portal Inmobiliario ↗
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}

function Highlight({ label, value, icon }: { label: string; value: any; icon: string }) {
  return (
    <div className="text-center">
      <div className="text-2xl mb-1">{icon}</div>
      <div className="font-serif text-xl md:text-2xl text-[#0a0a0a] font-semibold">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">{label}</div>
    </div>
  );
}
