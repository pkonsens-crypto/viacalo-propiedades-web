// lib/utils.ts
import slugify from "slugify";

export function makeSlug(parts: (string | number | null | undefined)[]): string {
  const base = parts.filter((p) => p !== null && p !== undefined && p !== "").join("-");
  return slugify(String(base), { lower: true, strict: true, locale: "es" }).slice(0, 90);
}

export function formatUf(n?: number | null): string {
  if (n == null) return "—";
  return n.toLocaleString("es-CL");
}

export function formatClp(uf?: number | null, ufValueClp = 38000): string {
  if (uf == null) return "—";
  return Math.round(uf * ufValueClp).toLocaleString("es-CL");
}

export function pickFirst<T>(...values: (T | null | undefined)[]): T | null {
  for (const v of values) {
    if (v !== null && v !== undefined && v !== "") return v as T;
  }
  return null;
}
