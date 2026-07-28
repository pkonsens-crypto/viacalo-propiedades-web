// app/page.tsx — Home con search bar restaurada
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";
import { formatUf, formatClp } from "@/lib/utils";

export const revalidate = 60;

const COMMUNES = ["Las Condes", "Vitacura", "Lo Barnechea", "La Reina", "Providencia", "Ñuñoa", "Colina", "Huechuraba"];

function Hero() {
  return (
    <section
      className="relative text-[#ffffff] py-24 md:py-32 text-center"
      style={{
        backgroundImage: "linear-gradient(135deg, rgba(15,36,56,0.85), rgba(15,36,56,0.65)), url('https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=1600&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="max-w-[1240px] mx-auto px-6 md:px-8">
        <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-6">
          Corretaje Boutique · Asistido por IA
        </div>
        <h1 className="font-serif text-4xl md:text-6xl text-[#ffffff] mb-5 font-medium leading-tight">
          El hogar correcto,<br />
          <em className="text-[#ef4444] italic font-normal">encontrado con precisión.</em>
        </h1>
        <p className="text-base md:text-lg max-w-2xl mx-auto mb-10 md:mb-12 opacity-90 font-light">
          Curamos cada propiedad de nuestro portfolio en la Zona Oriente de Santiago. Asesoría humana cercana, infraestructura digital de clase mundial, respuesta inteligente las 24 horas.
        </p>

        {/* Search bar */}
        <form
          action="/propiedades"
          method="GET"
          className="bg-white text-gray-800 max-w-4xl mx-auto p-3 md:p-4 grid grid-cols-2 md:grid-cols-[1.2fr_1fr_1fr_1fr_auto] gap-2 md:gap-0 items-stretch shadow-2xl"
        >
          <div className="px-3 md:px-5 py-2 md:border-r border-[#e5e5e5] text-left">
            <div className="text-[10px] tracking-widest uppercase text-gray-500 mb-1">Operación</div>
            <select name="operation" className="border-none text-sm md:text-base bg-transparent w-full outline-none cursor-pointer">
              <option value="">Todas</option>
              <option value="sale">Venta</option>
              <option value="rent">Arriendo</option>
            </select>
          </div>
          <div className="px-3 md:px-5 py-2 md:border-r border-[#e5e5e5] text-left">
            <div className="text-[10px] tracking-widest uppercase text-gray-500 mb-1">Comuna</div>
            <select name="commune" className="border-none text-sm md:text-base bg-transparent w-full outline-none cursor-pointer">
              <option value="">Todas</option>
              {COMMUNES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="px-3 md:px-5 py-2 md:border-r border-[#e5e5e5] text-left">
            <div className="text-[10px] tracking-widest uppercase text-gray-500 mb-1">Tipo</div>
            <select name="type" className="border-none text-sm md:text-base bg-transparent w-full outline-none cursor-pointer">
              <option value="">Todos</option>
              <option value="apartment">Departamento</option>
              <option value="house">Casa</option>
              <option value="office">Oficina</option>
              <option value="land">Terreno</option>
            </select>
          </div>
          <div className="px-3 md:px-5 py-2 md:border-r border-[#e5e5e5] text-left">
            <div className="text-[10px] tracking-widest uppercase text-gray-500 mb-1">Precio máx UF</div>
            <input
              type="number"
              name="maxUf"
              placeholder="Ej: 8000"
              className="border-none text-sm md:text-base bg-transparent w-full outline-none"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 md:col-span-1 bg-[#0a0a0a] text-[#ffffff] py-3 md:py-5 px-6 md:px-8 text-xs tracking-widest uppercase font-medium hover:bg-[#dc2626] transition-colors"
          >
            Buscar
          </button>
        </form>
      </div>
    </section>
  );
}

function StatsBar({ totalProperties }: { totalProperties: number }) {
  const stats = [
    { num: totalProperties > 0 ? `${totalProperties}+` : "30+", label: "Propiedades curadas" },
    { num: "<60s", label: "Respuesta promedio" },
    { num: "24/7", label: "Asistencia con IA" },
    { num: "5★", label: "Trato cercano garantizado" },
  ];
  return (
    <div className="bg-[#262626] text-[#ffffff] py-10 text-center">
      <div className="max-w-5xl mx-auto px-6 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="font-serif text-3xl md:text-4xl text-[#ef4444] font-medium">{s.num}</div>
            <div className="text-[10px] tracking-[0.25em] uppercase opacity-80 mt-1">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

type PropertyRow = {
  id: string; slug: string; title: string; commune: string | null;
  operation: string | null; price_uf: number | null; price_clp: number | null;
  bedrooms: number | null; bathrooms_full: number | null; total_area: number | null;
  parking_lots: number | null; cover_image: string | null;
};

function compactTitle(title: string): string {
  if (!title) return "";
  const clean = title.replace(/\b(en venta|en arriendo|en alquiler|venta de|arriendo de)\b/gi, "").replace(/\s+/g, " ").trim();
  return clean.length > 70 ? clean.slice(0, 67) + "..." : clean;
}

function PropertyCard({ p }: { p: PropertyRow }) {
  const isRent = p.operation === "rent";
  return (
    <Link href={`/propiedades/${p.slug}`} className="block bg-white border border-[#e5e5e5] hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 overflow-hidden">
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
}

function AvmSection() {
  return (
    <section id="tasacion" className="py-16 md:py-24 text-[#ffffff] relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0a0a0a 0%, #262626 100%)" }}>
      <div className="max-w-[1240px] mx-auto px-6 md:px-8 grid md:grid-cols-[1.1fr_1fr] gap-10 md:gap-16 items-center relative">
        <div>
          <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-4">Exclusivo de ViaCalo · Powered by AI</div>
          <h2 className="font-serif text-3xl md:text-5xl mb-5 text-[#ffffff]">
            ¿Cuánto vale tu propiedad <em className="text-[#ef4444] italic">hoy?</em>
          </h2>
          <p className="text-sm md:text-base opacity-90 mb-6 md:mb-8">
            Nuestra inteligencia artificial cruza comparables del mercado actual, datos de tu comuna y atributos de tu propiedad para entregarte una estimación de valor en menos de 60 segundos. Gratis y sin compromiso.
          </p>
          <ul className="space-y-2 mb-6 md:mb-8 text-sm">
            <li>✦ Rango estimado en UF con base en mercado real</li>
            <li>✦ PDF descargable con el detalle de los comparables</li>
            <li>✦ Asesoría personal opcional con Caterina después</li>
            <li>✦ Confidencial · No compartimos tus datos</li>
          </ul>
          <Link href="/tasacion-express" className="inline-block bg-[#dc2626] text-white px-8 py-4 text-xs tracking-widest uppercase font-medium hover:bg-[#ffffff] hover:text-[#0a0a0a] transition-colors">
            Calcular valor →
          </Link>
        </div>
        <div className="bg-white text-gray-800 p-6 md:p-10 shadow-2xl">
          <div className="text-[11px] tracking-widest text-[#dc2626] uppercase mb-4">Próximamente</div>
          <h3 className="font-serif text-2xl md:text-3xl text-[#0a0a0a] mb-4 md:mb-6 font-medium">Tasación Express IA</h3>
          <p className="text-sm text-gray-600 mb-4 md:mb-6 leading-relaxed">
            En 60 segundos: ingresa dirección, m², dormitorios y baños. Nuestra IA te entrega un rango estimado en UF junto con los comparables del mercado.
          </p>
          <div className="text-[10px] text-gray-500 leading-relaxed border-t border-[#e5e5e5] pt-3">
            Estimación de Valor de Mercado. No constituye tasación legal ni puede usarse para fines bancarios o tributarios.
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const { data: properties } = await supabasePublic
    .from("properties_public")
    .select("id, slug, title, commune, operation, price_uf, price_clp, bedrooms, bathrooms_full, total_area, parking_lots, cover_image, published_at")
    .order("published_at", { ascending: false })
    .limit(6);
  const { count } = await supabasePublic.from("properties_public").select("id", { count: "exact", head: true });

  return (
    <>
      <Hero />
      <StatsBar totalProperties={count ?? 0} />
      <section id="propiedades" className="py-16 md:py-24 bg-[#ffffff]">
        <div className="max-w-[1240px] mx-auto px-6 md:px-8">
          <div className="text-center mb-10 md:mb-16">
            <span className="text-[11px] tracking-[0.4em] text-[#dc2626] uppercase mb-3 md:mb-4 block">Selección destacada</span>
            <h2 className="font-serif text-3xl md:text-5xl text-[#0a0a0a] mb-3 md:mb-4">Propiedades <em className="text-[#dc2626] italic">curadas</em></h2>
            <p className="text-sm md:text-base text-gray-600 max-w-xl mx-auto">Cada propiedad es visitada, fotografiada y verificada antes de ser publicada.</p>
          </div>
          {!properties || properties.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>Nuestras propiedades están en proceso de carga.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {(properties as PropertyRow[]).map((p) => <PropertyCard key={p.id} p={p} />)}
            </div>
          )}
          <div className="text-center mt-12">
            <Link href="/propiedades" className="inline-block border border-[#0a0a0a] text-[#0a0a0a] px-8 py-3 text-xs tracking-widest uppercase hover:bg-[#0a0a0a] hover:text-[#ffffff] transition-colors">
              Ver todo el portfolio
            </Link>
          </div>
        </div>
      </section>
      <AvmSection />
    </>
  );
}
