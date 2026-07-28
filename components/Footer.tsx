// components/Footer.tsx — Footer con info de contacto actualizada
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#0a1827] text-[#ffffff] py-12 md:py-16 text-sm">
      <div className="max-w-[1240px] mx-auto px-6 md:px-8">
        <div className="grid md:grid-cols-[1.4fr_1fr_1fr_1fr] gap-8 md:gap-10 mb-10">
          <div>
            <div className="font-serif text-3xl text-[#ffffff] font-semibold tracking-wider">
              VIA CALÓ
              <span className="block text-[9px] tracking-[0.35em] text-[#ef4444] uppercase text-center mt-0.5">
                Propiedades
              </span>
            </div>
            <p className="opacity-70 mt-4 leading-relaxed text-xs">
              Corretaje boutique especializado en Zona Oriente de Santiago. Asesoría humana cercana, asistida por inteligencia artificial.
            </p>
          </div>
          <div>
            <h4 className="text-[11px] tracking-[0.25em] uppercase text-[#ef4444] mb-4 font-medium">Explorar</h4>
            <ul className="space-y-2 opacity-70">
              <li><Link href="/propiedades?operation=sale" className="hover:opacity-100">Propiedades en venta</Link></li>
              <li><Link href="/propiedades?operation=rent" className="hover:opacity-100">Propiedades en arriendo</Link></li>
              <li><Link href="/tasacion-express" className="hover:opacity-100">Tasación Express</Link></li>
              <li><Link href="/blog" className="hover:opacity-100">Blog inmobiliario</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] tracking-[0.25em] uppercase text-[#ef4444] mb-4 font-medium">Servicios</h4>
            <ul className="space-y-2 opacity-70">
              <li>Para compradores</li>
              <li>Para vendedores</li>
              <li>Para arrendadores</li>
              <li>Asesoría inversión</li>
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] tracking-[0.25em] uppercase text-[#ef4444] mb-4 font-medium">Contacto</h4>
            <ul className="space-y-2 opacity-70 text-xs">
              <li>
                <a href="https://wa.me/56961564098" target="_blank" rel="noopener noreferrer" className="hover:opacity-100">
                  WhatsApp: +56 9 6156 4098
                </a>
              </li>
              <li>
                <a href="mailto:caterina@viacalopropiedades.cl" className="hover:opacity-100">
                  caterina@viacalopropiedades.cl
                </a>
              </li>
              <li>Las Condes, Santiago</li>
              <li>@viacalopropiedades</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row justify-between opacity-50 text-xs gap-2">
          <span>© 2026 Vía Caló Propiedades · Todos los derechos reservados</span>
          <span>Política de privacidad · Términos</span>
        </div>
      </div>
    </footer>
  );
}
