// components/ChatWidget.tsx — Widget flotante de chat Caló
"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const SESSION_KEY = "viacalo_chat_session";
const HISTORY_KEY = "viacalo_chat_history";

function newSessionId() {
  return "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const GREETING: Msg = {
  role: "assistant",
  content:
    "Hola, soy Caló, asesora virtual de Vía Caló Propiedades. Le ayudo a encontrar su próxima propiedad en Las Condes, Vitacura, Lo Barnechea y alrededores. ¿En qué le puedo orientar?",
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Inicializar sesión y cargar historial
  useEffect(() => {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = newSessionId();
      localStorage.setItem(SESSION_KEY, id);
    }
    setSessionId(id);
    const stored = localStorage.getItem(HISTORY_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Msg[];
        if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed);
      } catch {}
    }
  }, []);

  // Persistir historial
  useEffect(() => {
    if (messages.length > 1) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    }
  }, [messages]);

  // Auto-scroll al fondo
  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const newMessages: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          messages: newMessages,
          source_path: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      const data = await res.json();
      if (data.ok && data.reply) {
        setMessages([...newMessages, { role: "assistant", content: data.reply }]);
        if (data.handoff && data.whatsapp_url) {
          setWhatsappUrl(data.whatsapp_url);
        }
        if (!open) setUnread(true);
      } else {
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content: data.error || "Tuve un problema técnico. ¿Querés escribirnos por WhatsApp?",
          },
        ]);
        if (data.whatsapp_url) setWhatsappUrl(data.whatsapp_url);
      }
    } catch (e: any) {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Sin conexión. Probá refrescar la página." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function clearChat() {
    if (!confirm("¿Empezar una nueva conversación? Se perderá el historial actual.")) return;
    const id = newSessionId();
    localStorage.setItem(SESSION_KEY, id);
    localStorage.removeItem(HISTORY_KEY);
    setSessionId(id);
    setMessages([GREETING]);
    setWhatsappUrl(null);
  }

  function handleOpen() {
    setOpen(true);
    setUnread(false);
  }

  return (
    <>
      {/* Botón flotante */}
      {!open && (
        <button
          onClick={handleOpen}
          aria-label="Abrir chat con Caló"
          className="fixed bottom-5 right-5 flex items-center gap-2 px-4 py-3 rounded-full shadow-2xl"
          style={{ zIndex: 9998, backgroundColor: "#0a0a0a", color: "#ffffff" }}
        >
          <span className="text-2xl" aria-hidden="true">💬</span>
          <span className="font-medium text-sm tracking-wide">Hablá con Caló</span>
          {unread && (
            <span
              className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
              style={{ backgroundColor: "#ef4444" }}
            />
          )}
        </button>
      )}

      {/* Panel del chat */}
      {open && (
        <div
          className="fixed inset-x-0 bottom-0 md:bottom-5 md:right-5 md:left-auto md:w-[400px] md:h-[600px] flex flex-col shadow-2xl"
          style={{
            zIndex: 9998,
            backgroundColor: "#ffffff",
            maxHeight: "100vh",
            height: "100vh",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-4 border-b border-[#e5e5e5]"
            style={{ backgroundColor: "#0a0a0a", color: "#ffffff" }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-serif text-lg"
                style={{ backgroundColor: "#dc2626", color: "#ffffff" }}
              >
                L
              </div>
              <div>
                <div className="font-serif text-lg">Caló</div>
                <div className="text-[10px] tracking-widest uppercase opacity-80">
                  Asesora · ViaCalo
                </div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="p-2 hover:opacity-70"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>

          {/* Mensajes */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
            style={{ backgroundColor: "#ffffff" }}
          >
            {messages.map((m, i) => (
              <Message key={i} role={m.role} content={m.content} />
            ))}
            {loading && (
              <div className="flex justify-start">
                <div
                  className="px-4 py-2 rounded-2xl text-sm"
                  style={{ backgroundColor: "#ffffff", color: "#0a0a0a" }}
                >
                  <span className="inline-block animate-pulse">Caló escribiendo…</span>
                </div>
              </div>
            )}

            {whatsappUrl && (
              <div className="pt-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center py-3 px-4 text-xs tracking-widest uppercase font-medium rounded text-white"
                  style={{ backgroundColor: "#25D366" }}
                >
                  💬 Hablar con Caterina por WhatsApp
                </a>
                <div className="text-[10px] text-center text-gray-500 mt-2">
                  Llevamos el contexto de esta conversación
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-[#e5e5e5] px-3 py-3" style={{ backgroundColor: "#ffffff" }}>
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Escriba su mensaje…"
                disabled={loading}
                className="flex-1 border border-[#e5e5e5] px-4 py-2.5 text-sm bg-white focus:border-[#dc2626] focus:outline-none rounded"
                style={{ color: "#0a0a0a" }}
              />
              <button
                onClick={send}
                disabled={loading || !input.trim()}
                aria-label="Enviar mensaje"
                className="px-4 py-2.5 text-xs tracking-widest uppercase font-medium rounded disabled:opacity-40"
                style={{ backgroundColor: "#0a0a0a", color: "#ffffff" }}
              >
                Enviar
              </button>
            </div>
            <div className="flex justify-between items-center mt-2 px-1">
              <button
                onClick={clearChat}
                className="text-[10px] text-gray-500 hover:text-[#dc2626]"
              >
                ↻ Nueva conversación
              </button>
              <div className="text-[10px] text-gray-400">
                Powered by AI · Vía Caló Propiedades
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Message({ role, content }: { role: string; content: string }) {
  const isUser = role === "user";
  // Convertir slugs entre comillas a links
  const parts = renderContent(content);

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className="px-4 py-2 rounded-2xl text-sm max-w-[85%] leading-relaxed whitespace-pre-wrap"
        style={{
          backgroundColor: isUser ? "#0a0a0a" : "#ffffff",
          color: isUser ? "#ffffff" : "#0a0a0a",
          border: isUser ? "none" : "1px solid #e5e5e5",
        }}
      >
        {parts}
      </div>
    </div>
  );
}

function renderContent(content: string) {
  // Convierte slugs entre comillas dobles a links a /propiedades/{slug}
  const regex = /"([a-z0-9][a-z0-9-]{3,}[a-z0-9])"/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    const slug = match[1];
    parts.push(
      <a
        key={`a${i++}`}
        href={`/propiedades/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
        style={{ color: "#dc2626" }}
      >
        ver propiedad ↗
      </a>,
    );
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  return parts.length > 0 ? parts : content;
}
