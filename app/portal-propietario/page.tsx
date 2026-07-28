// app/portal-propietario/page.tsx — landing con form magic link
"use client";
import { useState } from "react";

export default function PortalPropietarioLoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/propietarios/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) setSent(true);
    else setError("No se pudo enviar el link");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="font-serif text-4xl text-[#0a0a0a]">VIA CALÓ</div>
          <div className="text-xs tracking-[0.35em] text-[#dc2626] uppercase mt-1">Portal propietarios</div>
        </div>
        {!sent ? (
          <form onSubmit={submit} className="space-y-4 bg-[#fafafa] p-6 border">
            <label className="block text-xs uppercase tracking-widest text-gray-500">Tu email registrado</label>
            <input
              type="email"
              required
              placeholder="tu@email.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full bg-[#dc2626] text-white py-3 text-xs tracking-widest uppercase">
              Enviarme link de acceso
            </button>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <p className="text-xs text-gray-500 pt-2">Te mandamos un link seguro a tu email. Sin contraseña. Válido 30 min.</p>
          </form>
        ) : (
          <div className="text-center bg-[#fafafa] p-6 border">
            <div className="text-2xl mb-2">📬</div>
            <p className="text-sm text-gray-700">Revisá tu email. Si tu cuenta existe, encontrarás el link para acceder.</p>
          </div>
        )}
      </div>
    </main>
  );
}
