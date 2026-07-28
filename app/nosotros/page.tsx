// app/nosotros/page.tsx — Quiénes somos
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Vía Caló Propiedades es una boutique inmobiliaria especializada en Zona Oriente de Santiago. Curaduría real, asesoría humana cercana, tecnología asistida por inteligencia artificial las 24 horas.",
};

export default function NosotrosPage() {
  return (
    <div className="bg-[#ffffff]">
      {/* Hero */}
      <section
        className="relative text-[#ffffff] py-24 md:py-32 text-center"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgba(15,36,56,0.85), rgba(15,36,56,0.65)), url('https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=1600&q=80')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <div className="text-[11px] tracking-[0.4em] text-[#ef4444] uppercase mb-4">
            Nosotros
          </div>
          <h1 className="font-serif text-4xl md:text-5xl mb-5 leading-tight">
            Una boutique inmobiliaria
            <br />
            <em className="text-[#ef4444] italic font-normal">con corazón humano y mente digital.</em>
          </h1>
          <p className="opacity-90 max-w-2xl mx-auto">
            Curamos cada propiedad de nuestro portfolio en la Zona Oriente de Santiago. Pocas, buenas y con la atención que cada cliente merece.
          </p>
        </div>
      </section>

      {/* Historia */}
      <section className="py-16 md:py-24 px-6 md:px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-serif text-3xl text-[#0a0a0a] mb-6">Quiénes somos</h2>
          <div className="space-y-5 text-gray-700 leading-relaxed text-base">
            <p>
              <strong className="text-[#0a0a0a]">Vía Caló Propiedades</strong> nace de la convicción de que el corretaje inmobiliario en Chile necesita una nueva forma de hacerse: con menos publicaciones genéricas y más atención al cliente, con menos llamadas frías y más confianza, con menos espera y más respuestas inmediatas.
            </p>
            <p>
              Operamos como <strong className="text-[#0a0a0a]">boutique</strong> en la Zona Oriente de Santiago. Eso significa que preferimos administrar pocas propiedades pero conocerlas bien — visitarlas en persona, fotografiarlas con cuidado, escribir descripciones honestas y verificar lo que decimos antes de publicar.
            </p>
            <p>
              Para complementar la cercanía humana, integramos <strong className="text-[#0a0a0a]">inteligencia artificial</strong> que responde consultas de potenciales compradores y arrendatarios las 24 horas. Nuestra IA califica los leads, agenda visitas y nos avisa cuando vale la pena tomar el teléfono. Esa combinación nos permite ser pequeños y entregar un servicio que parece de inmobiliaria grande.
            </p>
            <p>
              Trabajamos con compradores que buscan precisión, vendedores que valoran transparencia y arrendatarios que quieren claridad. No con todos, pero sí con los correctos.
            </p>
          </div>

          {/* Pilares */}
          <div className="grid md:grid-cols-3 gap-6 mt-14">
            <Pilar
              icon="✦"
              titulo="Curaduría real"
              texto="Cada propiedad es visitada, fotografiada y verificada en persona. No publicamos lo que no conocemos."
            />
            <Pilar
              icon="⚡"
              titulo="Respuesta < 60 segundos"
              texto="Nuestra IA conversacional responde tus consultas las 24 horas. Lo importante lo atiende Caterina."
            />
            <Pilar
              icon="◆"
              titulo="Experiencia digital"
              texto="Tasaciones express, alertas inteligentes, matching automático. La tecnología de las grandes inmobiliarias internacionales, aplicada a tu operación."
            />
          </div>

          {/* CTA */}
          <div className="text-center mt-16 pt-12 border-t border-[#e5e5e5]">
            <p className="text-gray-600 mb-6">¿Querés conversar con nosotros?</p>
            <a
              href="https://wa.me/56961564098?text=Hola%2C%20me%20gustar%C3%ADa%20conocerlos%20mejor"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-[#25D366] text-white px-8 py-4 text-xs tracking-widest uppercase font-medium"
            >
              💬 Escribinos por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

function Pilar({ icon, titulo, texto }: { icon: string; titulo: string; texto: string }) {
  return (
    <div className="bg-white border border-[#e5e5e5] p-6 text-center">
      <div className="text-3xl text-[#dc2626] mb-3">{icon}</div>
      <h3 className="font-serif text-xl text-[#0a0a0a] mb-2">{titulo}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{texto}</p>
    </div>
  );
}
