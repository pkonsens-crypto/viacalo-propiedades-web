// app/tasacion-express/page.tsx — Tasación Express IA
"use client";

import { useState } from "react";
import Link from "next/link";

const COMMUNES = ["Las Condes", "Vitacura", "Lo Barnechea", "La Reina", "Providencia", "Ñuñoa", "Colina", "Huechuraba"];

type ApiOK = {
  ok: true;
  estimated_min_uf: number;
  estimated_max_uf: number;
  median_uf: number;
  median_per_m2: number;
  comparables_count: number;
  comparables: Array<{
    title: string;
    commune: string;
    total_area: number;
    bedrooms: number;
    price_uf: number;
    price_per_m2: number;
    slug: string;
  }>;
  narrative: string;
};
type ApiKO = { ok: false; error: string; whatsapp?: string };
type ApiResp = ApiOK | ApiKO;

export default function TasacionExpressPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);

    const fd = new FormData(e.currentTarget);
    const body = {
      email: (fd.get("email") as string) || undefined,
      phone: (fd.get("phone") as string) || undefined,
      address: fd.get("address") as string,
      commune: fd.get("commune") as string,
      property_type: fd.get("property_type") as string,
      total_area: Number(fd.get("total_area")),
      useful_area: fd.get("useful_area") ? Number(fd.get("useful_area")) : undefined,
      bedrooms: Number(fd.get("bedrooms")),
      bathrooms: Number(fd.get("bathrooms")),
      parking: Number(fd.get("parking") || 0),
      year_built: fd.get("year_built") ? Number(fd.get("year_built")) : undefined,
      has_garden: fd.get("has_garden") === "on",
      has_quincho: fd.get("has_quincho") === "on",
      has_pool: fd.get("has_pool") === "on",
    };

    try {
      const r = await fetch("/api/tasacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: ApiResp = await r.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#ffffff] min-h-screen">
      {/* Hero */}
      <section className="bg-[#0a0a0a] text-[#ffffff] py-12 md:py-16 px-6 md:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-3">Powered by IA</div>
          <h1 className="font-serif text-3xl md:text-5xl mb-4 leading-tight">
            ¿Cuánto vale tu propiedad <em className="text-[#ef4444] italic">hoy?</em>
          </h1>
          <p className="opacity-90 max-w-xl mx-auto text-sm md:text-base">
            Nuestra inteligencia artificial cruza comparables del mercado actual de tu comuna y entrega una estimación de valor en menos de 60 segundos. Gratis y sin compromiso.
          </p>
        </div>
      </section>

      <section className="py-10 md:py-16 px-6 md:px-8">
        <div className="max-w-3xl mx-auto">
          {!result && (
            <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] p-6 md:p-10 space-y-5">
              <h2 className="font-serif text-2xl text-[#0a0a0a] mb-2">Datos de tu propiedad</h2>
              <p className="text-sm text-gray-600 mb-4">
                Mientras más exacto, mejor la estimación. Tus datos son confidenciales y no se comparten con terceros.
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                <Field label="Dirección *" name="address" placeholder="Av. Apoquindo 4501, Depto 1502" required />
                <SelectField label="Comuna *" name="commune" options={COMMUNES} required />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <SelectField
                  label="Tipo *"
                  name="property_type"
                  options={[
                    { value: "apartment", label: "Departamento" },
                    { value: "house", label: "Casa" },
                  ]}
                  required
                />
                <Field label="m² totales *" name="total_area" type="number" min={10} max={2000} required />
                <Field label="m² útiles" name="useful_area" type="number" min={10} max={2000} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Field label="Dormitorios *" name="bedrooms" type="number" min={0} max={20} required defaultValue="3" />
                <Field label="Baños *" name="bathrooms" type="number" min={1} max={20} required defaultValue="2" />
                <Field label="Estacionamientos" name="parking" type="number" min={0} max={10} defaultValue="1" />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Field label="Año construcción" name="year_built" type="number" min={1900} max={new Date().getFullYear()} placeholder="Ej: 2015" />
                <div></div>
              </div>

              <div className="pt-3 border-t border-[#e5e5e5]">
                <div className="text-[10px] tracking-widest uppercase text-gray-500 mb-3">Características adicionales</div>
                <div className="grid grid-cols-3 gap-4">
                  <CheckField label="Jardín" name="has_garden" />
                  <CheckField label="Quincho" name="has_quincho" />
                  <CheckField label="Piscina" name="has_pool" />
                </div>
              </div>

              <div className="pt-3 border-t border-[#e5e5e5] grid md:grid-cols-2 gap-4">
                <Field label="Email (opcional)" name="email" type="email" placeholder="tu@correo.cl" />
                <Field label="Teléfono (opcional)" name="phone" type="tel" placeholder="+56 9 1234 5678" />
              </div>
              <p className="text-xs text-gray-500">
                Si nos dejas tu contacto, te enviamos un PDF con el informe completo y nos contactamos para refinar la estimación con visita en persona.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0a0a0a] text-[#ffffff] py-4 text-xs tracking-widest uppercase font-medium hover:bg-[#dc2626] transition-colors disabled:opacity-50"
              >
                {loading ? "Calculando con IA…" : "Calcular valor de mi propiedad"}
              </button>

              <div className="text-[10px] text-gray-500 leading-relaxed text-center pt-2">
                Esta es una estimación de valor de mercado. No constituye tasación legal ni puede usarse para fines bancarios o tributarios.
              </div>
            </form>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-5 mt-6 text-sm">
              {error}
            </div>
          )}

          {result && !result.ok && (
            <div className="bg-white border border-[#e5e5e5] p-8 text-center">
              <h2 className="font-serif text-2xl text-[#0a0a0a] mb-3">Necesitamos conversar</h2>
              <p className="text-gray-700 mb-6">{result.error}</p>
              {result.whatsapp && (
                <a
                  href={result.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-[#25D366] text-white px-8 py-4 text-xs tracking-widest uppercase font-medium"
                >
                  💬 Hablar con un asesor por WhatsApp
                </a>
              )}
              <button
                onClick={() => setResult(null)}
                className="block mx-auto mt-6 text-xs text-gray-500 underline"
              >
                Intentar con otros datos
              </button>
            </div>
          )}

          {result && result.ok && <Result data={result} onReset={() => setResult(null)} />}
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
  min,
  max,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  max?: number;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        defaultValue={defaultValue}
        className="w-full border border-[#e5e5e5] text-sm py-2.5 px-3 bg-white focus:border-[#dc2626] focus:outline-none"
      />
    </label>
  );
}

function CheckField({ label, name }: { label: string; name: string }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none border border-[#e5e5e5] px-3 py-2.5 bg-white hover:border-[#dc2626] transition-colors">
      <input type="checkbox" name={name} className="w-4 h-4 accent-[#dc2626]" />
      <span className="text-sm text-[#0a0a0a]">{label}</span>
    </label>
  );
}

function SelectField({
  label,
  name,
  options,
  required,
}: {
  label: string;
  name: string;
  options: string[] | Array<{ value: string; label: string }>;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-widest uppercase text-gray-500 block mb-1">{label}</span>
      <select
        name={name}
        required={required}
        className="w-full border border-[#e5e5e5] text-sm py-2.5 px-3 bg-white focus:border-[#dc2626] focus:outline-none"
      >
        <option value="">Seleccionar...</option>
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o} value={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value}>{o.label}</option>
          ),
        )}
      </select>
    </label>
  );
}

function Result({ data, onReset }: { data: ApiOK; onReset: () => void }) {
  const whatsappMsg = encodeURIComponent(
    `Hola, hice una tasación express y me dio entre UF ${data.estimated_min_uf} y UF ${data.estimated_max_uf}. Me gustaría conversar para refinar la estimación con visita en persona.`
  );

  return (
    <div className="space-y-6">
      {/* Rango destacado */}
      <div className="bg-[#0a0a0a] text-[#ffffff] p-8 md:p-10 text-center">
        <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-3">Rango estimado</div>
        <div className="font-serif text-4xl md:text-6xl mb-2">
          UF {data.estimated_min_uf.toLocaleString("es-CL")} <span className="opacity-60">–</span> UF {data.estimated_max_uf.toLocaleString("es-CL")}
        </div>
        <div className="text-xs opacity-70 mt-3">
          Mediana: UF {data.median_uf.toLocaleString("es-CL")} · UF/m² promedio del mercado en tu comuna: {data.median_per_m2}
        </div>
        <div className="text-[10px] opacity-60 mt-4">Basado en {data.comparables_count} comparables activos en el mercado actual</div>
      </div>

      {/* Narrativa IA */}
      <div className="bg-white border border-[#e5e5e5] p-6 md:p-8">
        <h3 className="font-serif text-xl text-[#0a0a0a] mb-3">Informe del analista</h3>
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{data.narrative}</p>
      </div>

      {/* Comparables */}
      <div className="bg-white border border-[#e5e5e5] p-6 md:p-8">
        <h3 className="font-serif text-xl text-[#0a0a0a] mb-4">Comparables analizados</h3>
        <div className="space-y-2 text-sm">
          {data.comparables.map((c, i) => (
            <Link
              key={i}
              href={`/propiedades/${c.slug}`}
              className="flex items-center justify-between py-2 border-b border-[#e5e5e5]/40 hover:text-[#dc2626]"
            >
              <span className="flex-1 pr-3">
                {c.commune} · {c.bedrooms} dorm · {c.total_area} m²
              </span>
              <span className="text-right">
                <span className="font-medium">UF {c.price_uf.toLocaleString("es-CL")}</span>
                <span className="text-xs text-gray-500 block">UF {c.price_per_m2}/m²</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* CTAs */}
      <div className="grid md:grid-cols-2 gap-4">
        <a
          href={`https://wa.me/56961564098?text=${whatsappMsg}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center py-5 text-xs tracking-widest uppercase font-medium text-white"
          style={{ backgroundColor: "#25D366" }}
        >
          💬 Refinar con un asesor por WhatsApp
        </a>
        <button
          onClick={onReset}
          className="block text-center py-5 text-xs tracking-widest uppercase font-medium border border-[#0a0a0a] text-[#0a0a0a]"
        >
          ↻ Hacer otra tasación
        </button>
      </div>

      <div className="text-[10px] text-gray-500 leading-relaxed text-center pt-4">
        Esta es una estimación de valor de mercado generada con datos públicos. No constituye tasación legal ni puede usarse para fines bancarios o tributarios.
      </div>
    </div>
  );
}
