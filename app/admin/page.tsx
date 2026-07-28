// app/admin/page.tsx
// Panel interno con botón "Sincronizar ahora" + status de la integración MercadoLibre.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type SyncResult = {
  ok?: boolean;
  total?: number;
  added?: number;
  updated?: number;
  failed?: number;
  duration_ms?: number;
  error?: string;
  errors?: { itemId: string; msg: string }[];
};

type RewriteResult = {
  ok?: boolean;
  processed?: number;
  successful?: number;
  failed?: number;
  error?: string;
};

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [mlStatus, setMlStatus] = useState<string>("");
  const [rewriting, setRewriting] = useState(false);
  const [rewriteResult, setRewriteResult] = useState<RewriteResult | null>(null);
  const [digesting, setDigesting] = useState(false);
  const [digestResult, setDigestResult] = useState<any>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("sync_secret") || sessionStorage.getItem("sync_secret") || "";
    if (stored) {
      setSecret(stored);
      setSaved(true);
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("ml") === "connected") {
      setMlStatus(`✅ MercadoLibre conectado (seller_id: ${params.get("seller")})`);
    } else if (params.get("ml_error")) {
      setMlStatus(`❌ Error: ${params.get("ml_error")}`);
    }
  }, []);

  function saveSecret() {
    sessionStorage.setItem("sync_secret", secret);
    localStorage.setItem("sync_secret", secret);
    setSaved(true);
  }

  async function runDigest() {
    setDigesting(true);
    setDigestResult(null);
    try {
      const res = await fetch("/api/cron/daily-digest", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json();
      setDigestResult(data);
    } catch (e: any) {
      setDigestResult({ error: e.message });
    } finally {
      setDigesting(false);
    }
  }

  async function runRewrite(force: boolean) {
    setRewriting(true);
    setRewriteResult(null);
    try {
      const url = force ? "/api/admin/rewrite-all?force=1&limit=50" : "/api/admin/rewrite-all?limit=50";
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json();
      setRewriteResult(data);
    } catch (e: any) {
      setRewriteResult({ error: e.message });
    } finally {
      setRewriting(false);
    }
  }

  async function runSync() {
    setSyncing(true);
    setResult(null);
    try {
      const res = await fetch("/api/sync/portal-inmobiliario", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json();
      setResult(data);
    } catch (e: any) {
      setResult({ error: e.message });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#ffffff] py-12 px-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-serif text-4xl text-[#0a0a0a] mb-2">Panel interno</h1>
        <p className="text-gray-600 mb-10">
          Vía Caló Propiedades · Sincronización con Portal Inmobiliario
        </p>

        {/* Secret */}
        <section className="bg-white border border-[#e5e5e5] p-6 mb-6">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">
            1. Tu SYNC_SECRET
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Lo guardamos sólo en sessionStorage de tu navegador. Es el valor de la env
            var <code>SYNC_SECRET</code>.
          </p>
          <div className="flex gap-3">
            <input
              type="password"
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value);
                setSaved(false);
              }}
              placeholder="aace8edf06a92b712500df2e7198a058..."
              className="flex-1 border border-[#e5e5e5] px-4 py-2 text-sm font-mono"
            />
            <button
              onClick={saveSecret}
              className="bg-[#0a0a0a] text-[#ffffff] px-6 py-2 text-xs tracking-widest uppercase"
            >
              Guardar
            </button>
          </div>
          {saved && (
            <p className="text-xs text-green-700 mt-2">✅ Secreto guardado en sesión</p>
          )}
        </section>

        {/* OAuth MercadoLibre */}
        <section className="bg-white border border-[#e5e5e5] p-6 mb-6">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">
            2. Conexión con MercadoLibre
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Hacé clic abajo para autorizar el acceso a las propiedades. Te lleva a
            mercadolibre.cl y vuelve solo. Sólo hay que hacer esto la primera vez (o si
            se invalida el refresh token).
          </p>
          <Link
            href="/api/auth/ml/start"
            className="inline-block bg-[#FFE600] text-[#333] px-6 py-3 text-xs tracking-widest uppercase font-semibold"
          >
            🔗 Conectar MercadoLibre
          </Link>
          {mlStatus && (
            <p className="text-sm mt-4 font-mono whitespace-pre-wrap">{mlStatus}</p>
          )}
        </section>

        {/* Sync */}
        <section className="bg-white border border-[#e5e5e5] p-6 mb-6">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">
            3. Sincronizar propiedades
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Trae todas las propiedades activas desde Portal Inmobiliario, las guarda en
            Supabase y sube las imágenes a Cloudinary. Tarda ~30-60 segundos para 30
            propiedades.
          </p>
          <button
            onClick={runSync}
            disabled={!saved || syncing}
            className="bg-[#dc2626] text-white px-8 py-3 text-xs tracking-widest uppercase font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {syncing ? "Sincronizando…" : "Sincronizar ahora"}
          </button>

          {result && (
            <div className="mt-6 p-4 bg-[#ffffff] border border-[#e5e5e5] text-sm">
              {result.error ? (
                <p className="text-red-700">❌ {result.error}</p>
              ) : (
                <>
                  <p className="font-medium text-[#0a0a0a] mb-2">
                    ✅ Sincronización completa
                  </p>
                  <ul className="space-y-1 text-gray-700">
                    <li>
                      Total procesadas:{" "}
                      <strong>{result.total}</strong>
                    </li>
                    <li>
                      Agregadas: <strong>{result.added}</strong>
                    </li>
                    <li>
                      Actualizadas: <strong>{result.updated}</strong>
                    </li>
                    <li>
                      Fallidas: <strong>{result.failed}</strong>
                    </li>
                    <li>
                      Duración:{" "}
                      <strong>
                        {result.duration_ms
                          ? (result.duration_ms / 1000).toFixed(1)
                          : "?"}
                        s
                      </strong>
                    </li>
                  </ul>
                  {result.errors && result.errors.length > 0 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-red-700">
                        Ver errores ({result.errors.length})
                      </summary>
                      <pre className="text-xs mt-2 overflow-auto">
                        {JSON.stringify(result.errors, null, 2)}
                      </pre>
                    </details>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        {/* OpenAI Rewrite */}
        <section className="bg-white border border-[#e5e5e5] p-6 mb-6">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">
            4. Reescribir descripciones con IA
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Usa OpenAI para reescribir las descripciones del Portal Inmobiliario en tono boutique ViaCalo. Procesa hasta 50 propiedades por vez. Costo aprox: $0.002 USD por descripción.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => runRewrite(false)}
              disabled={!saved || rewriting}
              className="bg-[#0a0a0a] text-[#ffffff] px-6 py-3 text-xs tracking-widest uppercase font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {rewriting ? "Procesando…" : "Reescribir las que faltan"}
            </button>
            <button
              onClick={() => runRewrite(true)}
              disabled={!saved || rewriting}
              className="border border-[#dc2626] text-[#dc2626] px-6 py-3 text-xs tracking-widest uppercase font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Forzar reescribir todas
            </button>
          </div>

          {rewriteResult && (
            <div className="mt-6 p-4 bg-[#ffffff] border border-[#e5e5e5] text-sm">
              {rewriteResult.error ? (
                <p className="text-red-700">❌ {rewriteResult.error}</p>
              ) : (
                <ul className="space-y-1 text-gray-700">
                  <li>Procesadas: <strong>{rewriteResult.processed}</strong></li>
                  <li>Exitosas: <strong className="text-green-700">{rewriteResult.successful}</strong></li>
                  <li>Fallidas: <strong className={rewriteResult.failed ? "text-red-700" : ""}>{rewriteResult.failed}</strong></li>
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Daily Digest */}
        <section className="bg-white border border-[#e5e5e5] p-6 mb-6">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">
            5. Reporte diario de leads
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Disparar manualmente el reporte que se envía cada día a las 8am (Chile) a <strong>caterina@viacalopropiedades.cl</strong>. Incluye leads calientes, conversaciones del sitio y Portal, propiedades más consultadas y sugerencias de qué destacar.
          </p>
          <button
            onClick={runDigest}
            disabled={!saved || digesting}
            className="bg-[#0a0a0a] text-[#ffffff] px-6 py-3 text-xs tracking-widest uppercase font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {digesting ? "Generando…" : "📧 Enviar reporte ahora"}
          </button>

          {digestResult && (
            <div className="mt-6 p-4 bg-[#ffffff] border border-[#e5e5e5] text-sm">
              {digestResult.error ? (
                <p className="text-red-700">❌ {digestResult.error}</p>
              ) : (
                <>
                  <p className="text-green-700 mb-2">✅ Reporte enviado</p>
                  <p className="text-xs text-gray-700"><strong>Asunto:</strong> {digestResult.subject}</p>
                  {digestResult.totals && (
                    <ul className="text-xs text-gray-700 mt-2 space-y-1">
                      <li>Conversaciones nuevas: <strong>{digestResult.totals.new_conversations}</strong></li>
                      <li>Sitio web: <strong>{digestResult.totals.web_conversations}</strong></li>
                      <li>Portal Inmobiliario: <strong>{digestResult.totals.portal_conversations}</strong></li>
                      <li>Tasaciones: <strong>{digestResult.totals.tasaciones}</strong></li>
                      <li>Handoffs a WhatsApp: <strong>{digestResult.totals.handoffs_to_whatsapp}</strong></li>
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-serif text-2xl text-[#0a0a0a] mb-4">Módulos</h2>
          <div className="grid grid-cols-3 gap-3">
            <Link href="/admin/crm" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">👥</div>
              <div className="text-xs uppercase tracking-widest">CRM Leads</div>
            </Link>
            <Link href="/admin/orden-visita" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">📋</div>
              <div className="text-xs uppercase tracking-widest">Orden de Visita</div>
            </Link>
            <Link href="/admin/propietarios" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">🏛️</div>
              <div className="text-xs uppercase tracking-widest">Propietarios</div>
            </Link>
            <Link href="/admin/contratos" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">📝</div>
              <div className="text-xs uppercase tracking-widest">Contratos</div>
            </Link>
            <Link href="/admin/cobros" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">💰</div>
              <div className="text-xs uppercase tracking-widest">Cobros y Liquidaciones</div>
            </Link>
            <Link href="/admin/reportes" className="border border-[#0a0a0a] p-4 text-center hover:bg-[#0a0a0a] hover:text-white transition">
              <div className="text-2xl mb-1">📊</div>
              <div className="text-xs uppercase tracking-widest">Reportes</div>
            </Link>
          </div>
          <div className="text-center mt-6 space-x-4 text-sm">
            <Link href="/propiedades" className="text-[#dc2626] hover:text-[#0a0a0a] underline">Ver propiedades →</Link>
            <Link href="/tasacion-express" className="text-[#dc2626] hover:text-[#0a0a0a] underline">Tasación Express →</Link>
            <Link href="/portal-propietario" className="text-[#dc2626] hover:text-[#0a0a0a] underline">Portal Propietario →</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
