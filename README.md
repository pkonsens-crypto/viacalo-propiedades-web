# Vía Caló Propiedades

Plataforma web boutique para corretaje de propiedades. Reemplaza Ofinet ($150-200K CLP/mes) con costo operativo bajo (~$5-40K CLP/mes).

## Features

- 🏠 Catálogo público de propiedades (sync automático desde MercadoLibre / Portal Inmobiliario)
- 🤖 Chatbot "Caló" IA 24/7 con contexto del catálogo completo
- 💰 Tasación Express IA con comparables reales
- 📋 **Órdenes de Visita** — busca propiedades por criterios y envía email al cliente
- 👥 CRM básico de clientes
- 📧 Digest diario de leads calientes a `caterina@viacalopropiedades.cl`
- 🔄 Autoresponder de preguntas en Portal Inmobiliario
- 📱 Diseño mobile-first, menú hamburguesa, lightbox de fotos

## Stack

- Next.js 16 (App Router, Turbopack)
- TypeScript + Tailwind v4
- Supabase (Postgres + RLS)
- Cloudinary (imágenes)
- Resend (emails)
- OpenAI GPT-4o-mini (chatbot, tasación, reescritor)
- Vercel (hosting + cron)

## Setup rápido (7 pasos)

### 1. Supabase
- Crear proyecto nuevo en https://supabase.com (región `sa-east-1`)
- SQL Editor → pegar y ejecutar `supabase/schema.sql`
- Settings → API → copiar URL + anon key + service role key

### 2. Cloudinary
- Crear cuenta gratis en https://cloudinary.com
- Copiar cloud_name, API key, API secret

### 3. Resend
- Crear cuenta en https://resend.com
- Verificar dominio `viacalopropiedades.cl` (DNS records)
- Crear API key

### 4. OpenAI
- Crear key en https://platform.openai.com/api-keys
- Agregar $10-20 USD de crédito

### 5. MercadoLibre / Portal Inmobiliario
- La app "Vía Caló Sync" ya está creada según Caterina
- Verificar en https://developers.mercadolibre.cl/devcenter:
  - Redirect URI: `https://viacalopropiedades.cl/api/auth/ml/callback`
  - Webhook URL: `https://viacalopropiedades.cl/api/webhooks/ml`
  - Topics marcados: `items`, `questions`
- Copiar App ID y Client Secret

### 6. Deploy en Vercel
```bash
# Local
git init
git add .
git commit -m "init viacalo"
git remote add origin https://github.com/tu-user/viacalo-propiedades-web.git
git push -u origin main
```
Luego en Vercel:
- Import Project desde GitHub
- Agregar TODAS las env vars del `.env.example`
- Deploy
- Configurar dominio `viacalopropiedades.cl` en Settings → Domains

### 7. Conectar MercadoLibre + primer sync
- Abrir `viacalopropiedades.cl/admin`
- Ingresar `SYNC_SECRET`
- Click "Conectar MercadoLibre" → autorizar con cuenta de Caterina
- Click "Sincronizar ahora" → trae las 75 propiedades

## Estructura

```
app/
  page.tsx                       — Home boutique
  propiedades/                   — Listado + detalle
  tasacion-express/              — Tasación IA
  nosotros/ contacto/            — Páginas info
  admin/
    page.tsx                     — Panel: sync, reescritor, digest
    orden-visita/page.tsx        — NUEVO: crear orden de visita
  api/
    chat/                        — Chatbot Caló
    tasacion/                    — Endpoint tasación
    orden-visita/                — NUEVO: crear + enviar orden
    admin/rewrite/               — Reescribir descripciones IA
    cron/daily-digest/           — Email diario a Caterina
    sync/portal-inmobiliario/    — Sync desde ML
    webhooks/ml/                 — Autoresponder preguntas ML
    auth/ml/                     — OAuth MercadoLibre
components/
  Header, Footer, MobileMenu, ChatWidget, Lightbox, CollapsibleSection
lib/
  supabase, mercadolibre, openai, chatContext, ordenVisita, dailyDigest, comparables
supabase/
  schema.sql                     — Schema completo (correr una vez)
```

## Órdenes de Visita — el módulo estrella

Reemplaza la función principal que Caterina usa en Ofinet.

**Flujo:**
1. Admin va a `/admin/orden-visita`
2. Ingresa datos del cliente (nombre + email + teléfono)
3. Aplica filtros (operación, comuna, precio, dormitorios)
4. Ve las propiedades matcheadas del catálogo
5. Selecciona las que le enviará (marca checkboxes)
6. Click "Enviar orden por email"
7. El cliente recibe email boutique con las propiedades + botón WhatsApp
8. La orden queda registrada en tabla `ordenes_visita` para historial

## Contactos Caterina
- WhatsApp: +56 9 6156 4098
- Fono 2: +56 9 8786 3355
- Email: caterina@viacalopropiedades.cl

## Ahorro proyectado
- Ofinet actual: ~$150.000-200.000 CLP/mes
- Este stack: ~$5.000-40.000 CLP/mes
- **Ahorro anual: $1.200.000-1.800.000 CLP**
