-- ============================================================
-- Agronomus (farmapp) — initial schema
--
-- Idempotent on purpose: safe to push onto a database that was
-- already set up manually via the SQL editor (create table if not
-- exists, drop policy/trigger if exists, add column if not exists).
-- ============================================================

-- ---------- Companies & membership ----------

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Needed so the creator can read the row back immediately: the SELECT policy
  -- is checked on INSERT..RETURNING *before* the membership trigger fires.
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- Upgrade path for databases created before the created_by fix.
alter table public.companies add column if not exists created_by uuid default auth.uid();

create table if not exists public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

-- Membership check used by every RLS policy.
-- SECURITY DEFINER so policies on company_members itself don't recurse.
create or replace function public.is_company_member(p_company_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.company_members m
    where m.company_id = p_company_id and m.user_id = auth.uid()
  );
$$;

-- Creator automatically becomes owner of a new company.
create or replace function public.handle_new_company()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.company_members (company_id, user_id, role)
  values (new.id, auth.uid(), 'owner');
  return new;
end;
$$;

drop trigger if exists on_company_created on public.companies;
create trigger on_company_created
  after insert on public.companies
  for each row execute function public.handle_new_company();

-- ---------- Master data ----------

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  partner_type text not null default 'internal' check (partner_type in ('internal', 'external')),
  external_id text,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.asset_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  category_id uuid references public.asset_categories (id) on delete set null,
  license_plate text,
  chassis_number text,
  owner_partner_id uuid references public.partners (id) on delete set null,
  operator_partner_id uuid references public.partners (id) on delete set null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  description text,
  unit text not null default 'l' check (unit in ('l', 'kg')),
  price_per_unit numeric, -- Ft / unit
  created_at timestamptz not null default now()
);

create table if not exists public.work_types (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  description text,
  work_mode text not null default 'machine' check (work_mode in ('machine', 'manual')),
  created_at timestamptz not null default now()
);

create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  nickname text,
  description text,
  location text,
  size_ha numeric not null default 0,
  crop text,
  color text,
  status text not null default 'active' check (status in ('active', 'fallow', 'archived')),
  block_id text,
  topographical_number text,
  ownership text,
  owner_partner_id uuid references public.partners (id) on delete set null,
  lat double precision,
  lng double precision,
  -- Parcel boundary polygon: JSON array of [lat, lng] pairs (closed ring optional)
  boundary jsonb,
  created_at timestamptz not null default now()
);

-- Upgrade path for databases created before the map polygon update.
alter table public.fields add column if not exists boundary jsonb;

-- ---------- Worksheets ----------

create table if not exists public.worksheets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  identifier text not null,
  external_id text,
  status text not null default 'draft'
    check (status in ('draft', 'issued', 'in_progress', 'completed', 'approved', 'closed')),
  worker_partner_id uuid references public.partners (id) on delete set null,
  asset_id uuid references public.assets (id) on delete set null,
  work_type_id uuid references public.work_types (id) on delete set null,
  start_date date,
  end_date date,
  issue_date date,
  starting_engine_hours numeric,
  ending_engine_hours numeric,
  refueled_l numeric,
  fuel_used_l numeric,
  use_mixture boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mixtures (
  id uuid primary key default gen_random_uuid(),
  worksheet_id uuid not null references public.worksheets (id) on delete cascade,
  name text,
  position int not null default 1
);

create table if not exists public.mixture_items (
  id uuid primary key default gen_random_uuid(),
  mixture_id uuid not null references public.mixtures (id) on delete cascade,
  material_id uuid not null references public.materials (id) on delete cascade,
  dose_per_ha numeric not null default 0
);

create table if not exists public.work_rows (
  id uuid primary key default gen_random_uuid(),
  worksheet_id uuid not null references public.worksheets (id) on delete cascade,
  field_id uuid not null references public.fields (id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  planned_area_ha numeric not null default 0,
  worked_area_ha numeric
);

create table if not exists public.work_row_materials (
  id uuid primary key default gen_random_uuid(),
  work_row_id uuid not null references public.work_rows (id) on delete cascade,
  material_id uuid not null references public.materials (id) on delete cascade,
  dose_per_ha numeric,
  total_amount numeric
);

-- ---------- Indexes ----------

create index if not exists idx_partners_company on public.partners (company_id);
create index if not exists idx_asset_categories_company on public.asset_categories (company_id);
create index if not exists idx_assets_company on public.assets (company_id);
create index if not exists idx_materials_company on public.materials (company_id);
create index if not exists idx_work_types_company on public.work_types (company_id);
create index if not exists idx_fields_company on public.fields (company_id);
create index if not exists idx_worksheets_company on public.worksheets (company_id);
create index if not exists idx_mixtures_worksheet on public.mixtures (worksheet_id);
create index if not exists idx_mixture_items_mixture on public.mixture_items (mixture_id);
create index if not exists idx_work_rows_worksheet on public.work_rows (worksheet_id);
create index if not exists idx_work_row_materials_row on public.work_row_materials (work_row_id);

-- ---------- Row Level Security ----------

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.partners enable row level security;
alter table public.asset_categories enable row level security;
alter table public.assets enable row level security;
alter table public.materials enable row level security;
alter table public.work_types enable row level security;
alter table public.fields enable row level security;
alter table public.worksheets enable row level security;
alter table public.mixtures enable row level security;
alter table public.mixture_items enable row level security;
alter table public.work_rows enable row level security;
alter table public.work_row_materials enable row level security;

-- companies: members (or the creator) can read; any authenticated user can
-- create; owners can delete.
drop policy if exists companies_select on public.companies;
create policy companies_select on public.companies
  for select using (public.is_company_member(id) or created_by = auth.uid());

drop policy if exists companies_insert on public.companies;
create policy companies_insert on public.companies
  for insert with check (auth.uid() is not null);

drop policy if exists companies_update on public.companies;
create policy companies_update on public.companies
  for update using (public.is_company_member(id));

drop policy if exists companies_delete on public.companies;
create policy companies_delete on public.companies
  for delete using (
    exists (
      select 1 from public.company_members m
      where m.company_id = id and m.user_id = auth.uid() and m.role = 'owner'
    )
  );

-- company_members: users see their own memberships (and those of their companies).
drop policy if exists company_members_select on public.company_members;
create policy company_members_select on public.company_members
  for select using (user_id = auth.uid() or public.is_company_member(company_id));

-- simple per-company policy for all tenant tables
drop policy if exists partners_all on public.partners;
create policy partners_all on public.partners
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists asset_categories_all on public.asset_categories;
create policy asset_categories_all on public.asset_categories
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists assets_all on public.assets;
create policy assets_all on public.assets
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists materials_all on public.materials;
create policy materials_all on public.materials
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists work_types_all on public.work_types;
create policy work_types_all on public.work_types
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists fields_all on public.fields;
create policy fields_all on public.fields
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists worksheets_all on public.worksheets;
create policy worksheets_all on public.worksheets
  for all using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

-- child tables: access through the parent worksheet's company
create or replace function public.worksheet_company(p_worksheet_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select company_id from public.worksheets where id = p_worksheet_id;
$$;

drop policy if exists mixtures_all on public.mixtures;
create policy mixtures_all on public.mixtures
  for all using (public.is_company_member(public.worksheet_company(worksheet_id)))
  with check (public.is_company_member(public.worksheet_company(worksheet_id)));

drop policy if exists work_rows_all on public.work_rows;
create policy work_rows_all on public.work_rows
  for all using (public.is_company_member(public.worksheet_company(worksheet_id)))
  with check (public.is_company_member(public.worksheet_company(worksheet_id)));

create or replace function public.mixture_company(p_mixture_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select w.company_id
  from public.mixtures x
  join public.worksheets w on w.id = x.worksheet_id
  where x.id = p_mixture_id;
$$;

drop policy if exists mixture_items_all on public.mixture_items;
create policy mixture_items_all on public.mixture_items
  for all using (public.is_company_member(public.mixture_company(mixture_id)))
  with check (public.is_company_member(public.mixture_company(mixture_id)));

create or replace function public.work_row_company(p_work_row_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select w.company_id
  from public.work_rows r
  join public.worksheets w on w.id = r.worksheet_id
  where r.id = p_work_row_id;
$$;

drop policy if exists work_row_materials_all on public.work_row_materials;
create policy work_row_materials_all on public.work_row_materials
  for all using (public.is_company_member(public.work_row_company(work_row_id)))
  with check (public.is_company_member(public.work_row_company(work_row_id)));

-- updated_at maintenance
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists worksheets_touch on public.worksheets;
create trigger worksheets_touch
  before update on public.worksheets
  for each row execute function public.touch_updated_at();
