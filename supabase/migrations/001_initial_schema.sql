-- 1. PROFILES (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  trace_preference text not null default 'caution' check (trace_preference in ('caution', 'avoid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. ALLERGENS & SYNONYMS (reference dictionary)
create table if not exists public.allergens (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  category text not null default 'common',
  is_default boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.allergen_synonyms (
  id uuid primary key default gen_random_uuid(),
  allergen_id uuid not null references public.allergens(id) on delete cascade,
  synonym text not null,
  is_trace_indicator boolean not null default false
);

-- 3. USER ALLERGENS (each user's active allergy profile)
create table if not exists public.user_allergens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  allergen_id uuid references public.allergens(id) on delete cascade,
  custom_name text,
  severity text not null default 'strict' check (severity in ('strict', 'moderate', 'mild')),
  avoid_traces boolean not null default true,
  created_at timestamptz not null default now(),
  constraint user_allergens_target_check check (allergen_id is not null or custom_name is not null)
);

create unique index if not exists user_allergens_unique_idx
  on public.user_allergens (user_id, allergen_id)
  where allergen_id is not null;

-- 4. PRODUCTS (cached OpenFoodFacts / scanned products)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  barcode text unique,
  name text not null,
  brand text,
  ingredients_text text,
  source text not null default 'ocr',
  created_at timestamptz not null default now()
);

-- 5. SCANS & SCAN FLAGS
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  raw_ocr_text text,
  cleaned_ingredients_text text,
  verdict text not null check (verdict in ('SAFE', 'CAUTION', 'AVOID', 'UNABLE_TO_VERIFY')),
  ai_explanation text,
  image_path text,
  ocr_confidence numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.scan_flags (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  matched_term text not null,
  allergen_name text not null,
  match_type text not null check (match_type in ('direct', 'synonym', 'trace', 'custom')),
  severity text not null check (severity in ('AVOID', 'CAUTION')),
  created_at timestamptz not null default now()
);

-- 6. CHAT MESSAGES (AI assistant history per user/scan)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scan_id uuid references public.scans(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
alter table public.profiles enable row level security;
alter table public.allergens enable row level security;
alter table public.allergen_synonyms enable row level security;
alter table public.user_allergens enable row level security;
alter table public.products enable row level security;
alter table public.scans enable row level security;
alter table public.scan_flags enable row level security;
alter table public.chat_messages enable row level security;

-- RLS POLICIES
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Users can delete own profile" on public.profiles
  for delete using (auth.uid() = id);

create policy "Anyone can read allergens" on public.allergens
  for select using (true);
create policy "Anyone can read allergen synonyms" on public.allergen_synonyms
  for select using (true);

create policy "Users manage own allergens" on public.user_allergens
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Authenticated users can read products" on public.products
  for select to authenticated using (true);
create policy "Authenticated users can insert products" on public.products
  for insert to authenticated with check (true);

create policy "Users manage own scans" on public.scans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own scan flags" on public.scan_flags
  for all using (
    exists (
      select 1 from public.scans
      where scans.id = scan_flags.scan_id and scans.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.scans
      where scans.id = scan_flags.scan_id and scans.user_id = auth.uid()
    )
  );

create policy "Users manage own chat messages" on public.chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- SEED COMMON ALLERGENS
insert into public.allergens (name, slug, category) values
  ('Peanuts', 'peanuts', 'common'),
  ('Tree Nuts', 'tree-nuts', 'common'),
  ('Milk / Dairy', 'milk-dairy', 'common'),
  ('Eggs', 'eggs', 'common'),
  ('Soy', 'soy', 'common'),
  ('Wheat / Gluten', 'wheat-gluten', 'common'),
  ('Fish', 'fish', 'common'),
  ('Shellfish', 'shellfish', 'common'),
  ('Sesame', 'sesame', 'common')
on conflict (slug) do nothing;