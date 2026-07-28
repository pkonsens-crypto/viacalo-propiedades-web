// app/contacto/page.tsx — Contacto con WhatsApp como CTA principal
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Escribinos por WhatsApp y te respondemos en menos de 60 segundos las 24 horas. También por email o agendá una llamada.",
};

export default function ContactoPage() {
  return (
    <div className="bg-[#ffffff] min-h-screen">
      <section className="py-16 md:py-24 px-6 md:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-[11px] tracking-[0.4em] text-[#dc2626] uppercase mb-4">Contacto</div>
          <h1 className="font-serif text-4xl md:text-5xl text-[#0a0a0a] mb-5 leading-tight">
            Conversemos <em className="text-[#dc2626] italic">hoy.</em>
          </h1>
          <p className="text-gray-600 max-w-xl mx-auto mb-12">
            Sin compromiso. Sin presión. Cuéntanos qué buscas y te respondemos en menos de 60 segundos, incluyendo fines de semana.
          </p>

          {/* WhatsApp principal */}
          <a
            href="https://wa.me/56961564098?text=Hola%2C%20me%20interesa%20conversar%20sobre%20una%20propiedad"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-3 bg-[#25D366] text-white px-10 py-5 text-sm tracking-widest uppercase font-medium hover:bg-[#128c7e] transition-colors w-full md:w-auto"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.030-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
            </svg>
            WhatsApp: +56 9 6156 4098
          </a>

          <div className="mt-6 text-xs text-gray-500">
            Respuesta promedio · menos de 60 segundos · 24 horas
          </div>

          {/* Otros canales */}
          <div className="mt-16 pt-12 border-t border-[#e5e5e5] grid md:grid-cols-2 gap-6 text-left">
            <a
              href="mailto:caterina@viacalopropiedades.cl"
              className="block bg-white border border-[#e5e5e5] p-6 hover:border-[#dc2626] transition-colors"
            >
              <div className="text-[11px] tracking-widest text-[#dc2626] uppercase mb-2">Email</div>
              <div className="font-serif text-xl text-[#0a0a0a] mb-1">caterina@viacalopropiedades.cl</div>
              <div className="text-xs text-gray-500">Respuesta en 24 horas hábiles</div>
            </a>
            <a
              href="https://wa.me/56961564098"
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white border border-[#e5e5e5] p-6 hover:border-[#dc2626] transition-colors"
            >
              <div className="text-[11px] tracking-widest text-[#dc2626] uppercase mb-2">WhatsApp</div>
              <div className="font-serif text-xl text-[#0a0a0a] mb-1">+56 9 6156 4098</div>
              <div className="text-xs text-gray-500">Lo más rápido · respuesta &lt; 60 segundos</div>
            </a>
          </div>

          {/* Ubicación */}
          <div className="mt-10 text-sm text-gray-600">
            📍 Las Condes, Santiago · Chile
          </div>
        </div>
      </section>
    </div>
  );
}
