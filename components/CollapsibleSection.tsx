// components/CollapsibleSection.tsx — Acordeón colapsable
"use client";
import { useState } from "react";

export default function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="mb-4 border border-[#e5e5e5] bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex justify-between items-center px-5 py-4 text-left hover:bg-[#ffffff] transition-colors"
        aria-expanded={open}
      >
        <h3 className="font-serif text-lg text-[#0a0a0a] font-medium">{title}</h3>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`text-[#dc2626] transition-transform ${open ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && <div className="px-5 pb-5 pt-2 border-t border-[#e5e5e5]/60">{children}</div>}
    </section>
  );
}
