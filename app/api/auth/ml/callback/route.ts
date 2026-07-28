// app/api/auth/ml/callback/route.ts
// Recibe el ?code= de MercadoLibre, lo intercambia por tokens y los guarda en Supabase.

import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/mercadolibre";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/admin?ml_error=${encodeURIComponent(error)}`, req.url)
    );
  }
  if (!code) {
    return NextResponse.json({ error: "missing code param" }, { status: 400 });
  }

  try {
    const tokens = await exchangeCodeForTokens(code);

    const sb = supabaseAdmin();
    const { error: upsertError } = await sb.from("integrations").upsert(
      {
        provider: "mercadolibre",
        user_id_external: String(tokens.user_id),
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        scope: tokens.scope,
        metadata: { connected_at: new Date().toISOString(), setup_pending: false },
      },
      { onConflict: "provider" }
    );

    if (upsertError) throw new Error(`Supabase upsert failed: ${upsertError.message}`);

    return NextResponse.redirect(
      new URL(`/admin?ml=connected&seller=${tokens.user_id}`, req.url)
    );
  } catch (e: any) {
    return NextResponse.redirect(
      new URL(`/admin?ml_error=${encodeURIComponent(e.message)}`, req.url)
    );
  }
}
