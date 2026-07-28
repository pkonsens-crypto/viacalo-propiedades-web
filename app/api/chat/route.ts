// app/api/chat/route.ts — Endpoint del chatbot Caló
import { NextResponse } from "next/server";
import { openai, MODEL_CHEAP } from "@/lib/openai";
import { loadPropertyCatalog, formatCatalogForPrompt, CHAT_SYSTEM_PROMPT } from "@/lib/chatContext";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type ChatMessage = { role: "user" | "assistant"; content: string };

type Body = {
  session_id: string;
  messages: ChatMessage[];
  lead?: { name?: string; email?: string; phone?: string };
  source_path?: string;
};

// Cache del catálogo en memoria (5 min)
let catalogCache: { text: string; expires: number } | null = null;

async function getCatalogText(): Promise<string> {
  const now = Date.now();
  if (catalogCache && catalogCache.expires > now) return catalogCache.text;
  const catalog = await loadPropertyCatalog();
  const text = formatCatalogForPrompt(catalog);
  catalogCache = { text, expires: now + 5 * 60 * 1000 };
  return text;
}

function detectHandoff(text: string): { cleaned: string; handoff: string | null } {
  const match = text.match(/\[HANDOFF_WHATSAPP:\s*([^\]]+)\]/);
  if (!match) return { cleaned: text.trim(), handoff: null };
  const handoff = match[1].trim();
  const cleaned = text.replace(/\[HANDOFF_WHATSAPP:[^\]]+\]/, "").trim();
  return { cleaned, handoff };
}

function buildLeadScore(messages: ChatMessage[], handoff: string | null): number {
  let score = 0;
  if (handoff) score += 40;
  const userMsgs = messages.filter((m) => m.role === "user").map((m) => m.content.toLowerCase());
  const all = userMsgs.join(" ");
  if (/\b(visitar|visita|agendar|ver la|conocer la|cuando puedo|cuándo puedo)\b/.test(all)) score += 25;
  if (/\b(precio|presupuesto|uf|millones|cuanto cuesta|cuánto cuesta)\b/.test(all)) score += 15;
  if (/\b(email|correo|whatsapp|telefono|teléfono|contacto)\b/.test(all)) score += 10;
  if (userMsgs.length >= 4) score += 10;
  return Math.min(score, 100);
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!body.session_id || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
  }

  // Truncar a últimas 16 messages para no inflar contexto
  const recent = body.messages.slice(-16);

  const catalogText = await getCatalogText();
  const systemPrompt = `${CHAT_SYSTEM_PROMPT}\n\n${catalogText}\n\nFin del catálogo. Si no hay coincidencias, sé honesta y ofrecé ayudar con lo que sí hay.`;

  let assistantText = "";
  try {
    const resp = await openai.chat.completions.create({
      model: MODEL_CHEAP,
      messages: [
        { role: "system", content: systemPrompt },
        ...recent.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.5,
      max_tokens: 400,
    });
    assistantText = resp.choices[0]?.message?.content?.trim() ?? "";
  } catch (e: any) {
    console.error("OpenAI chat error:", e.message);
    return NextResponse.json({
      ok: false,
      error: "Lo siento, tuve un problema técnico. ¿Querés escribirnos por WhatsApp?",
      whatsapp_url: "https://wa.me/56961564098",
    }, { status: 500 });
  }

  const { cleaned, handoff } = detectHandoff(assistantText);
  const newMessages: ChatMessage[] = [...recent, { role: "assistant", content: cleaned }];
  const leadScore = buildLeadScore(newMessages, handoff);

  // Persistir el lead/conversación (upsert por session_id)
  try {
    const sb = supabaseAdmin();
    await sb
      .from("chat_leads")
      .upsert(
        {
          session_id: body.session_id,
          name: body.lead?.name || null,
          email: body.lead?.email || null,
          phone: body.lead?.phone || null,
          messages: newMessages,
          lead_score: leadScore,
          source_path: body.source_path || null,
          updated_at: new Date().toISOString(),
          status: handoff ? "handoff" : "active",
        },
        { onConflict: "session_id" },
      );
  } catch (e: any) {
    console.error("No se pudo guardar chat_lead:", e.message);
  }

  // Auto-crear lead en CRM cuando el score es alto o hay handoff
  if ((leadScore >= 50 || handoff) && (body.lead?.email || body.lead?.phone)) {
    try {
      const { upsertLeadFromInteraction } = await import("@/lib/crm");
      await upsertLeadFromInteraction({
        full_name: body.lead?.name,
        email: body.lead?.email,
        phone: body.lead?.phone,
        source: "chat_calo",
        free_text_wants: handoff || newMessages.slice(-4).map((m) => `${m.role}: ${m.content}`).join("\n"),
        activity_body: `Conversación chat Caló. Score ${leadScore}. ${handoff ? "Solicitó handoff a Caterina." : ""}`,
      });
    } catch (e: any) {
      console.error("No se pudo crear lead CRM desde chat:", e.message);
    }
  }

  // Si hay handoff, construir el WhatsApp URL pre-cargado
  let whatsapp_url: string | null = null;
  if (handoff) {
    const ctx = handoff.slice(0, 280);
    whatsapp_url = `https://wa.me/56961564098?text=${encodeURIComponent(`Hola Caterina, vengo de hablar con Caló en el sitio. ${ctx}`)}`;
  }

  return NextResponse.json({
    ok: true,
    reply: cleaned,
    handoff: !!handoff,
    whatsapp_url,
    lead_score: leadScore,
  });
}
