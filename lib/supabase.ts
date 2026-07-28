// lib/supabase.ts — Clientes Supabase (server + browser)
import { createClient } from "@supabase/supabase-js";

export const supabasePublic = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * Cliente con SERVICE_ROLE — solo para usar desde API routes / server actions.
 * NUNCA importarlo en componentes del cliente (bypasses RLS).
 */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las env vars."
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
