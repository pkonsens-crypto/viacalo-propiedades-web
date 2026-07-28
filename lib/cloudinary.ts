// lib/cloudinary.ts — Re-upload de imágenes desde MercadoLibre a Cloudinary
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
  secure: true,
});

export async function uploadFromUrl(url: string, folder = "properties"): Promise<string | null> {
  try {
    const result = await cloudinary.uploader.upload(url, {
      folder,
      resource_type: "image",
      transformation: [{ quality: "auto:good", fetch_format: "auto" }],
      overwrite: false,
    });
    return result.secure_url;
  } catch (e) {
    console.error("Cloudinary upload failed for", url, e);
    return null;
  }
}

export async function uploadManyFromUrls(
  urls: string[],
  folder = "properties",
  maxConcurrent = 3
): Promise<string[]> {
  const out: string[] = [];
  for (let i = 0; i < urls.length; i += maxConcurrent) {
    const batch = urls.slice(i, i + maxConcurrent);
    const results = await Promise.all(batch.map((u) => uploadFromUrl(u, folder)));
    out.push(...results.filter((r): r is string => r !== null));
  }
  return out;
}
