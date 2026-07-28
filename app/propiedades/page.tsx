// app/propiedades/page.tsx — Listado con filtros por query params
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";
import { formatUf, formatClp } from "@/lib/utils";

export const revalidate = 60;

const COMMUNES = ["Las Condes", "Vitacura", "Lo Barnechea", "La Reina", "Providencia", "Ñuñoa", "Colina", "Huechuraba"];

function compactTitle(title: string): string {
  if (!title) return "";
  const clean = title.replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "").replace(/\s+/g, " ").trim();
  return clean.length > 70 ? clean.slice(0, 67) + "..." : clean;
}

type SearchParams = { operation?: string; commune?: string; type?: string; maxUf?: string };

export default async function PropertiesListPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  let query = supabasePublic
    .from("properties_public")
    .select("id, slug, title, commune, operation, price_uf, price_clp, bedrooms, bathrooms_full, total_area, parking_lots, cover_image, published_at, property_type")
    .order("published_at", { ascending: false });

  if (sp.operation) query = query.eq("operation", sp.operation);
  if (sp.commune) query = query.eq("commune", sp.commune);
  if (sp.type) query = query.eq("property_type", sp.type);
  if (sp.maxUf && !isNaN(Number(sp.maxUf))) query = query.lte("price_uf", Number(sp.maxUf));

  const { data: properties } = await query;

  const hasFilters = !!(sp.operation || sp.commune || sp.type || sp.maxUf);

  return (
    <div className="bg-[#ffffff] min-h-screen">
      <section className="bg-[#0a0a0a] text-[#ffffff] py-12 md:py-16 px-6 md:px-8">
        <div className="max-w-[1240px] mx-auto">
          <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-3">Portfolio</div>
          <h1 className="font-serif text-3xl md:text-5xl mb-3">Todas nuestras <em className="text-[#ef4444] italic">propiedades</em></h1>
          <p className="opacity-80 text-sm md:text-base">
            {properties?.length ?? 0} {properties?.length === 1 ? "propiedad" : "propiedades"} disponibles
            {hasFilters && " con los filtros aplicados"}
          </p>
        </div>
      </section>

      {/* Filtros */}
      <section className="bg-white border-b border-[#e5e5e5] py-4 px-6 md:px-8 sticky top-0 z-30 shadow-sm">
        <form action="/propiedades" method="GET" className="max-w-[1240px] mx-auto grid grid-cols-2 md:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3 items-end">
          <div>
            <label className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">Operación</label>
            <select name="operation" defaultValue={sp.operation || ""} className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white">
              <option value="">Todas</option>
              <option value="sale">Venta</option>
              <option value="rent">Arriendo</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">Comuna</label>
            <select name="commune" defaultValue={sp.commune || ""} className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white">
              <option value="">Todas</option>
              {COMMUNES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">Tipo</label>
            <select name="type" defaultValue={sp.type || ""} className="w-full border border-[#e5e5e5] text-sm py-2 px-3 bg-white">
              <option value="">Todos</option>
              <option value="apartment">Departamento</option>
              <option value="house">Casa</option>
              <option value="office">Oficina</option>
              <option value="land">Terreno</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">Máx UF</label>
            <input type="number" name="maxUf" defaultValue={sp.maxUf || ""} placeholder="8000" className="w-full border border-[#e5e5e5] text-sm py-2 px-3" />
          </div>
          <button type="submit" className="bg-[#0a0a0a] text-[#ffffff] py-2 px-6 text-xs tracking-widest uppercase font-medium col-span-2 md:col-span-1">
            Filtrar
          </button>
        </form>
      </section>

      <section className="py-10 md:py-16 px-6 md:px-8">
        <div className="max-w-[1240px] mx-auto">
          {!properties || properties.length === 0 ? (
            <div className="text-center py-20 text-gray-500">
              <p className="font-serif text-2xl text-[#0a0a0a] mb-3">No encontramos propiedades</p>
              <p className="text-sm">Probá ajustando los filtros o <Link href="/propiedades" className="text-[#dc2626] underline">ver todas las propiedades</Link>.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {properties.map((p: any) => {
                const isRent = p.operation === "rent";
                return (
                  <Link key={p.id} href={`/propiedades/${p.slug}`} className="block bg-white border border-[#e5e5e5] hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 overflow-hidden">
                    <div className="relative h-60 bg-cover bg-center bg-gray-200" style={p.cover_image ? { backgroundImage: `url(${p.cover_image})` } : {}}>
                      <span className={`absolute top-4 left-4 text-[#ffffff] px-3 py-1.5 text-[10px] tracking-widest uppercase ${isRent ? "bg-[#dc2626]" : "bg-[#0a0a0a]"}`}>
                        {isRent ? "Arriendo" : "Venta"}
                      </span>
                    </div>
                    <div className="p-5">
                      {p.commune && <div className="text-[11px] tracking-widest text-[#dc2626] uppercase mb-2">{p.commune}</div>}
                      <h3 className="font-serif text-lg md:text-xl text-[#0a0a0a] mb-3 leading-snug font-medium line-clamp-2 min-h-[3rem]">{compactTitle(p.title)}</h3>
                      <div className="font-serif text-xl md:text-2xl text-[#0a0a0a] font-semibold">
                        {p.price_uf ? `UF ${formatUf(p.price_uf)}${isRent ? " / mes" : ""}` : p.price_clp ? `$${p.price_clp.toLocaleString("es-CL")}${isRent ? " / mes" : ""}` : "Consultar"}
                      </div>
                      {p.price_uf && <div className="text-xs text-gray-500 mb-3">≈ ${formatClp(p.price_uf)} CLP{isRent ? " / mes" : ""}</div>}
                      <div className="flex gap-4 pt-3 border-t border-[#e5e5e5] text-xs text-gray-600 flex-wrap">
                        {p.bedrooms != null && <span><strong className="text-gray-900">{p.bedrooms}</strong> dorm</span>}
                        {p.bathrooms_full != null && <span><strong className="text-gray-900">{p.bathrooms_full}</strong> baños</span>}
                        {p.total_area != null && <span><strong className="text-gray-900">{p.total_area}</strong> m²</span>}
                        {p.parking_lots != null && p.parking_lots > 0 && <span><strong className="text-gray-900">{p.parking_lots}</strong> estac.</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
