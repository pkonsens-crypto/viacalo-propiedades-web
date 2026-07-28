// app/api/cron/daily-digest/route.ts — Reporte diario disparado por Vercel Cron
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { collectDigestData, renderDigestEmail } from "@/lib/dailyDigest";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function checkAuth(req: Request): boolean {
  // Vercel Cron envía Authorization: Bearer <CRON_SECRET>
  const expected = process.env.CRON_SECRET || process.env.SYNC_SECRET;
  if (!expected) return false;
  const header = req.headers.get("authorization");
  if (header === `Bearer ${expected}`) return true;
  // Vercel también envía un header propio cuando es cron interno
  const vercelCron = req.headers.get("x-vercel-cron");
  if (vercelCron === "1") return true;
  return false;
}

async function runDigest() {
  const data = await collectDigestData();
  const { subject, html, text } = renderDigestEmail(data);

  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "hola@viacalopropiedades.cl";
  const to = process.env.RESEND_TO_OWNER || "caterina@viacalopropiedades.cl";

  if (!resendKey) {
    throw new Error("RESEND_API_KEY no configurada");
  }

  const resend = new Resend(resendKey);
  const result = await resend.emails.send({
    from: `Caló · ViaCalo <${from}>`,
    to: [to],
    subject,
    html,
    text,
    replyTo: to,
  });

  // Log en sync_logs
  try {
    const sb = supabaseAdmin();
    await sb.from("sync_logs").insert({
      source: "daily_digest",
      trigger: "cron",
      metadata: {
        subject,
        totals: data.totals,
        hot_leads: data.hot_leads.length,
        warm_leads: data.warm_leads.length,
        promotion_suggestions: data.promotion_suggestions.length,
        resend_id: (result as any)?.data?.id || null,
        resend_error: (result as any)?.error?.message || null,
      },
    });
  } catch (e) {
    console.error("sync_logs insert failed:", (e as Error).message);
  }

  return { subject, totals: data.totals, resend: result };
}

export async function GET(req: Request) {
  // Vercel Cron usa GET
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runDigest();
    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    console.error("daily-digest failed:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // Para disparo manual desde /admin
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runDigest();
    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
