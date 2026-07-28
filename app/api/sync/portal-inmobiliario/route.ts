// app/api/sync/portal-inmobiliario/route.ts
// Sincroniza las propiedades de MercadoLibre/Portal Inmobiliario a Supabase.
// Se llama manualmente desde /admin o automáticamente vía Vercel Cron (ver vercel.json).

import { NextRequest, NextResponse } from "next/server";
import {
  refreshAccessToken,
  listSellerItemIds,
  getItemDetail,
  mapItemToProperty,
  extractImageUrls,
} from "@/lib/mercadolibre";
import { supabaseAdmin } from "@/lib/supabase";
import { uploadManyFromUrls } from "@/lib/cloudinary";
import { makeSlug } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutos máximo (Vercel Pro=300, Hobby=60)

function authorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const expected = `Bearer ${process.env.SYNC_SECRET}`;
  if (auth === expected) return true;
  // Vercel Cron envía un header propio si configurás CRON_SECRET
  const cronHeader = req.headers.get("x-vercel-cron");
  if (cronHeader && process.env.SYNC_SECRET) return true;
  return false;
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}

async function handleSync(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const sb = supabaseAdmin();
  const started = Date.now();
  let added = 0,
    updated = 0,
    failed = 0;
  const errors: { itemId: string; msg: string }[] = [];

  const url = new URL(req.url);
  const limit = parseInt(url.searchParams.get("limit") || "999", 10);
  const offset = parseInt(url.searchParams.get("offset") || "0", 10);

  try {
    const { access_token, seller_id } = await refreshAccessToken();
    const allItemIds = await listSellerItemIds(access_token, seller_id);
    const itemIds = allItemIds.slice(offset, offset + limit);

    for (const itemId of itemIds) {
      try {
        const { item, desc } = await getItemDetail(itemId, access_token);
        const base = mapItemToProperty(item, desc);

        // Verificar si ya existe
        const existing = await sb
          .from("properties")
          .select("id, images")
          .eq("external_id", base.external_id)
          .maybeSingle();

        // Subir imágenes a Cloudinary (sólo si es nueva)
        let images: string[] = (existing.data?.images as string[]) ?? [];
        if (!images.length) {
          const urls = extractImageUrls(item);
          if (urls.length) {
            images = await uploadManyFromUrls(urls, `properties/${item.id}`);
          }
        }

        const slug = makeSlug([
          base.property_type ?? "propiedad",
          base.bedrooms ? `${base.bedrooms}d` : null,
          base.commune,
          item.id,
        ]);

        const row = {
          ...base,
          slug,
          images,
          cover_image: images[0] ?? null,
          last_synced_at: new Date().toISOString(),
        };

        const { error } = await sb
          .from("properties")
          .upsert(row, { onConflict: "external_id" });

        if (error) {
          failed++;
          errors.push({ itemId, msg: error.message });
        } else if (existing.data) {
          updated++;
        } else {
          added++;
        }
      } catch (e: any) {
        failed++;
        errors.push({ itemId, msg: e.message ?? String(e) });
      }
    }

    await sb.from("sync_logs").insert({
      source: "portal_inmobiliario",
      trigger: req.headers.get("x-vercel-cron") ? "cron" : "manual",
      properties_synced: itemIds.length,
      properties_added: added,
      properties_updated: updated,
      properties_failed: failed,
      duration_ms: Date.now() - started,
      metadata: errors.length ? { errors: errors.slice(0, 10) } : {},
    });

    return NextResponse.json({
      ok: true,
      total: itemIds.length,
      added,
      updated,
      failed,
      duration_ms: Date.now() - started,
      errors: errors.slice(0, 10),
    });
  } catch (e: any) {
    await sb.from("sync_logs").insert({
      source: "portal_inmobiliario",
      trigger: "manual",
      duration_ms: Date.now() - started,
      error: e.message ?? String(e),
    });
    return NextResponse.json(
      { error: e.message ?? String(e) },
      { status: 500 }
    );
  }
}
