// app/layout.tsx — Layout global con Header + Footer en TODAS las páginas
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Vía Caló Propiedades · Corretaje Boutique en Zona Oriente, Santiago",
    template: "%s · Vía Caló Propiedades",
  },
  description:
    "Boutique inmobiliaria especializada en Zona Oriente de Santiago. Asesoría humana cercana asistida por inteligencia artificial las 24 horas. Encuentra tu próxima propiedad con precisión.",
  keywords: ["corredor de propiedades", "Las Condes", "Vitacura", "Lo Barnechea", "Ñuñoa", "Providencia", "departamentos en venta", "casas en arriendo", "tasación express", "inmobiliaria boutique"],
  authors: [{ name: "Vía Caló Propiedades" }],
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: "https://viacalopropiedades.cl",
    siteName: "Vía Caló Propiedades",
    title: "Vía Caló Propiedades · Corretaje Boutique en Zona Oriente",
    description: "Boutique inmobiliaria con asesoría humana y tecnología de clase mundial. Respuesta inteligente las 24 horas.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vía Caló Propiedades · Corretaje Boutique",
    description: "Boutique inmobiliaria con asesoría humana asistida por IA en Zona Oriente, Santiago.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL" className={`${cormorant.variable} ${inter.variable}`}>
      <body className="antialiased">
        <Header />
        <main>{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}
