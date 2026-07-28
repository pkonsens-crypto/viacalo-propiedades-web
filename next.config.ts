import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "*.mlstatic.com", // imágenes de Portal Inmobiliario/MercadoLibre
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["@supabase/supabase-js", "openai", "resend"],
  },
};

export default nextConfig;