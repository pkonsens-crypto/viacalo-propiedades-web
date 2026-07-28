// components/Header.tsx — Header global con menú mobile
import Link from "next/link";
import MobileMenu from "./MobileMenu";

export default function Header() {
  return (
    <>
      <div className="bg-[#0a0a0a] text-[#ffffff] text-xs">
        <div className="max-w-[1240px] mx-auto px-4 md:px-8 py-2 flex justify-between items-center">
          <span className="hidden sm:inline">📍 Boutique inmobiliaria · Zona Oriente, Santiago</span>
          <span className="sm:hidden text-[10px]">📍 Zona Oriente, Santiago</span>
          <span className="space-x-3 opacity-90 hidden md:block">
            <a href="https://wa.me/56961564098">+56 9 6156 4098</a>
            <span>·</span>
            <a href="mailto:caterina@viacalopropiedades.cl">caterina@viacalopropiedades.cl</a>
            <span>·</span>
            <a href="#">Instagram</a>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-50 bg-white border-b border-[#e5e5e5]">
        <nav className="max-w-[1240px] mx-auto px-4 md:px-8 py-4 md:py-5 flex justify-between items-center">
          <Link href="/" className="font-serif text-2xl md:text-3xl text-[#0a0a0a] font-semibold tracking-wider">
            VIA CALÓ
            <span className="block text-[8px] md:text-[9px] tracking-[0.35em] text-[#dc2626] uppercase text-center mt-0.5">
              Propiedades
            </span>
          </Link>
          <ul className="hidden md:flex gap-10 text-sm tracking-wide">
            <li><Link href="/propiedades" className="hover:text-[#dc2626] transition-colors">Propiedades</Link></li>
            <li><Link href="/tasacion-express" className="hover:text-[#dc2626] transition-colors">Tasación Express</Link></li>
            <li><Link href="/nosotros" className="hover:text-[#dc2626] transition-colors">Nosotros</Link></li>
            <li><Link href="/contacto" className="hover:text-[#dc2626] transition-colors">Contacto</Link></li>
          </ul>
          <Link
            href="/contacto"
            className="hidden md:inline-block bg-[#0a0a0a] text-[#ffffff] px-6 py-3 text-xs tracking-widest uppercase border border-[#0a0a0a] hover:bg-[#dc2626] hover:border-[#dc2626] transition-colors"
          >
            Conversemos
          </Link>
          <MobileMenu />
        </nav>
      </header>
    </>
  );
}
