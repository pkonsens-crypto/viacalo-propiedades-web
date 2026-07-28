import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const res = NextResponse.redirect(new URL("/portal-propietario", req.url));
  res.cookies.delete("prop_id");
  return res;
}
