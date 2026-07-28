// app/api/auth/ml/start/route.ts
// Visitá esta URL UNA VEZ para iniciar OAuth con MercadoLibre.
// Te redirige a auth.mercadolibre.cl → autorizás → te vuelve al callback.

import { NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/mercadolibre";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.redirect(getAuthUrl());
}
