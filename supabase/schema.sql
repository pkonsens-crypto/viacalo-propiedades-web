-- ============================================
-- Vía Caló Propiedades — Schema Supabase completo
-- Corré este archivo TODO en el SQL Editor (una sola vez, proyecto nuevo)
-- ============================================

-- 1. Tabla principal de propiedades (sincronizadas desde MercadoLibre)
create table if not exists public.properties_public (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  source text default 'portal_inmobiliario',
  status text default 'active',
  slug text unique,
  title text not null,
  description_original text,
  description_ai text,
  operation text,
  property_type text,
  price_uf numeric,
  price_clp bigint,
  currency text,
  expenses_clp bigint,
  bedrooms int,
  bathrooms_full int,
  bathrooms_half int,
  total_area numeric,
  covered_area numeric,
  parking_lots int default 0,
  has_storage boolean,
  has_balcony boolean,
  has_terrace boolean,
  construction_year int,
  orientation text,
  floor int,
  commune text,
  neighborhood text,
  address text,
  latitude numeric,
  longitude numeric,
  cover_image text,
  images jsonb default '[]'::jsonb,
  videos jsonb default '[]'::jsonb,
  virtual_tour_url text,
  raw_attributes jsonb default '{}'::jsonb,
  portal_url text,
  published_at timestamptz,
  updated_at timestamptz default now()
);
alter table public.properties_public enable row level security;
create policy "public read" on public.properties_public for select to anon using (true);
create index if not exists properties_public_commune_idx on public.properties_public (commune);
create index if not exists properties_public_operation_idx on public.properties_public (operation);
create index if not exists properties_public_price_idx on public.properties_public (price_uf);

-- 2. Integración OAuth (MercadoLibre)
create table if not exists public.integrations (
  provider text primary key,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  user_id_external text
);
alter table public.integrations enable row level security;

-- 3. Logs de sync
create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  source text,
  trigger text,
  metadata jsonb,
  created_at timestamptz default now()
);
alter table public.sync_logs enable row level security;

-- 4. Leads del chatbot + preguntas ML
create table if not exists public.chat_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  session_id text not null unique,
  source text default 'web',
  name text,
  email text,
  phone text,
  messages jsonb default '[]'::jsonb,
  interested_property_slug text,
  lead_score int default 0,
  status text default 'active',
  source_path text,
  ml_user_id text,
  ml_item_id text,
  user_agent text
);
alter table public.chat_leads enable row level security;
create policy "anon insert chat" on public.chat_leads for insert to anon with check (true);
create policy "anon update chat" on public.chat_leads for update to anon using (true) with check (true);
create index if not exists chat_leads_source_score_idx on public.chat_leads (source, lead_score desc);

-- 5. Tasación Express
create table if not exists public.tasacion_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  email text,
  phone text,
  address text not null,
  commune text not null,
  property_type text,
  total_area numeric,
  useful_area numeric,
  bedrooms int,
  bathrooms int,
  parking int,
  year_built int,
  has_garden boolean,
  has_quincho boolean,
  has_pool boolean,
  estimated_min_uf numeric,
  estimated_max_uf numeric,
  comparables_count int,
  ai_narrative text,
  status text default 'new'
);
alter table public.tasacion_leads enable row level security;
create policy "anon insert tasacion" on public.tasacion_leads for insert to anon with check (true);

-- 6. CRM clientes (NUEVO — Via Caló)
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  name text not null,
  email text unique,
  phone text,
  source text default 'manual',
  status text default 'active',
  notes text,
  interests jsonb default '{}'::jsonb
);
alter table public.clientes enable row level security;

-- 7. Órdenes de Visita (NUEVO — Via Caló)
create table if not exists public.ordenes_visita (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  sent_at timestamptz,
  client_id uuid references public.clientes(id) on delete set null,
  client_name text not null,
  client_email text,
  client_phone text,
  filters jsonb default '{}'::jsonb,
  properties jsonb default '[]'::jsonb,
  agent_note text,
  status text default 'created'
);
alter table public.ordenes_visita enable row level security;
create index if not exists ordenes_visita_created_idx on public.ordenes_visita (created_at desc);
create index if not exists ordenes_visita_client_idx on public.ordenes_visita (client_id);

-- ============================================
-- LISTO — schema completo para Vía Caló
-- ============================================
