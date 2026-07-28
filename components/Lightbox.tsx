// components/Lightbox.tsx — Galería expandible al hacer click
"use client";
import { useState, useEffect, useCallback } from "react";

export default function Lightbox({ images, title }: { images: string[]; title: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const close = useCallback(() => setOpenIndex(null), []);
  const next = useCallback(
    () => setOpenIndex((i) => (i === null ? null : (i + 1) % images.length)),
    [images.length]
  );
  const prev = useCallback(
    () => setOpenIndex((i) => (i === null ? null : (i - 1 + images.length) % images.length)),
    [images.length]
  );

  useEffect(() => {
    if (openIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    }
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, close, next, prev]);

  if (!images || images.length === 0) return null;

  return (
    <>
      {/* Galería grid clickable */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          className="relative h-[280px] md:h-[420px] bg-gray-200 overflow-hidden group"
        >
          <img
            src={images[0]}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute bottom-4 right-4 bg-white/90 text-[#0a0a0a] px-3 py-1.5 text-[10px] tracking-widest uppercase">
            📷 Ver galería ({images.length})
          </span>
        </button>
        <div className="hidden md:grid grid-cols-2 gap-2">
          {images.slice(1, 5).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setOpenIndex(i + 1)}
              className="relative h-[206px] bg-gray-200 overflow-hidden group"
            >
              <img
                src={img}
                alt={`${title} - ${i + 2}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Thumbnails extra */}
      {images.length > 5 && (
        <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
          {images.slice(5, 17).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setOpenIndex(i + 5)}
              className="relative h-20 md:h-24 bg-gray-200 overflow-hidden"
            >
              <img src={img} alt={`${title} - ${i + 6}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Modal lightbox */}
      {openIndex !== null && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
          onClick={close}
        >
          <button
            type="button"
            aria-label="Cerrar"
            onClick={close}
            className="absolute top-6 right-6 text-white p-2 z-10"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Anterior"
            onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute left-2 md:left-6 text-white p-3 bg-white/10 hover:bg-white/20 rounded-full"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-2 md:right-6 text-white p-3 bg-white/10 hover:bg-white/20 rounded-full"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <img
            src={images[openIndex]}
            alt={`${title} - foto ${openIndex + 1}`}
            className="max-w-[95vw] max-h-[90vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-6 left-0 right-0 text-center text-white text-sm">
            {openIndex + 1} / {images.length}
          </div>
        </div>
      )}
    </>
  );
}
