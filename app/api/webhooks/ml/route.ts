// app/api/webhooks/ml/route.ts
// Recibe webhooks de MercadoLibre.
// Para topic="questions" → genera respuesta automática con IA y la postea en ML.
// Para otros topics → solo loggea (por ahora).

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { handleMLQuestionNotification } from "@/lib/mlAutoresponder";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

type MLNotification = {
  resource?: string;
  user_id?: number;
  topic?: string;
  application_id?: number;
  attempts?: number;
  sent?: string;
  received?: string;
  actions?: string[];
};

export async function POST(req: NextRequest) {
  const body: MLNotification = await req.json().catch(() => ({}));

  const sb = supabaseAdmin();
  await sb.from("sync_logs").insert({
    source: "portal_inmobiliario",
    trigger: "webhook",
    metadata: body,
  });

  // Responder 200 inmediato a MercadoLibre — el procesamiento real va en background.
  // MercadoLibre exige respuesta <22 seg o reintenta.
  const responsePromise = NextResponse.json({ received: true });

  // Procesar preguntas asincrónicamente
  if (body.topic === "questions" && body.resource) {
    // Disparamos sin await — la respuesta se devuelve igual
    handleMLQuestionNotification({
      resource: body.resource,
      user_id: body.user_id || 0,
      topic: body.topic,
    })
      .then((result) => {
        return sb.from("sync_logs").insert({
          source: "portal_inmobiliario_autoreply",
          trigger: "ml_question",
          metadata: { ...body, result },
        });
      })
      .catch((err) => {
        console.error("ML auto-respond failed:", err.message);
        return sb.from("sync_logs").insert({
          source: "portal_inmobiliario_autoreply",
          trigger: "ml_question",
          metadata: { ...body, error: err.message },
        });
      });
  }

  return responsePromise;
}

export async function GET() {
  return NextResponse.json({ status: "ok", message: "ML webhook endpoint alive" });
}
