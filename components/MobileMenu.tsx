// components/MobileMenu.tsx — Menú hamburger para móvil
"use client";
import Link from "next/link";
import { useState, useEffect } from "react";

const NAV_ITEMS = [
  { href: "/propiedades", label: "Propiedades" },
  { href: "/tasacion-express", label: "Tasación Express" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menú"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="md:hidden flex items-center justify-center w-12 h-12 text-[#0a0a0a] rounded"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal"
          className="fixed inset-0 flex flex-col overflow-y-auto md:hidden"
          style={{ backgroundColor: "#ffffff", zIndex: 9999 }}
        >
          <div className="flex justify-between items-center px-6 py-5 border-b border-[#e5e5e5]" style={{ backgroundColor: "#ffffff" }}>
            <Link href="/" onClick={() => setOpen(false)} className="font-serif text-2xl text-[#0a0a0a] font-semibold tracking-wider">
              VIA CALÓ
              <span className="block text-[8px] tracking-[0.35em] text-[#dc2626] uppercase text-center mt-0.5">Propiedades</span>
            </Link>
            <button type="button" aria-label="Cerrar menú" onClick={() => setOpen(false)} className="flex items-center justify-center w-12 h-12 text-[#0a0a0a] rounded">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 flex flex-col px-6 py-8 space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="font-serif text-2xl text-[#0a0a0a] py-4 border-b border-[#e5e5e5]">
                {item.label}
              </Link>
            ))}

            <a
              href="https://wa.me/56961564098?text=Hola%2C%20me%20interesa%20conversar"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="block text-center py-4 mt-8 tracking-widest text-xs uppercase text-white"
              style={{ backgroundColor: "#25D366" }}
            >
              💬 WhatsApp ahora
            </a>

            <Link
              href="/contacto"
              onClick={() => setOpen(false)}
              className="block text-center py-4 mt-2 tracking-widest text-xs uppercase text-[#ffffff]"
              style={{ backgroundColor: "#0a0a0a" }}
            >
              Conversemos
            </Link>

            <div className="text-center text-xs text-gray-500 pt-10 space-y-2">
              <div>+56 9 6156 4098 · WhatsApp</div>
              <div>caterina@viacalopropiedades.cl</div>
              <div>Las Condes, Santiago</div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
