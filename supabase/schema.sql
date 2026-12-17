-- DICT Cavite Monitoring System
-- Run this entire file in the Supabase SQL Editor.

create table if not exists public.municipalities (
  id text primary key,
  name text not null,
  short_name text not null,
  kind text not null,
  population integer not null default 0,
  area_km2 numeric(10, 2) not null default 0,
  barangays integer not null default 0,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id text primary key,
  username text not null,
  password text not null,
  name text not null,
  email text,
  role text not null default 'user',
  office text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  name text not null,
  category text not null,
  municipality_id text references public.municipalities(id) on update cascade,
  status text not null,
  progress numeric(5, 2) not null default 0
    check (progress >= 0 and progress <= 100),
  budget numeric(16, 2) not null default 0
    check (budget >= 0),
  spent numeric(16, 2) not null default 0
    check (spent >= 0),
  start_date date,
  end_date date,
  lead text not null default '',
  notes text not null default '',
  location text not null default '',
  description text not null default '',
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude is null or (latitude >= -90 and latitude <= 90)),
  check (longitude is null or (longitude >= -180 and longitude <= 180))
);

create table if not exists public.infrastructure (
  id text primary key,
  name text not null,
  type text not null default '',
  description text not null default '',
  address text not null default '',
  latitude double precision,
  longitude double precision,
  status text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude is null or (latitude >= -90 and latitude <= 90)),
  check (longitude is null or (longitude >= -180 and longitude <= 180))
);

create table if not exists public.activities (
  id text primary key,
  name text not null,
  type text not null default '',
  description text not null default '',
  venue text not null default '',
  latitude double precision,
  longitude double precision,
  status text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude is null or (latitude >= -90 and latitude <= 90)),
  check (longitude is null or (longitude >= -180 and longitude <= 180))
);

create table if not exists public.alert_read_status (
  user_id text not null references public.app_users(id) on delete cascade,
  alert_id text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, alert_id)
);

-- Optional Supabase Auth profiles used by the nested login implementation.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  full_name text not null,
  email text not null,
  role text not null default 'user',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username));

-- Compatible columns for databases that already have the projects table.
alter table public.projects add column if not exists name text not null default '';
alter table public.projects add column if not exists category text not null default '';
alter table public.projects add column if not exists municipality_id text;
alter table public.projects add column if not exists status text not null default 'Planning';
alter table public.projects add column if not exists progress numeric(5, 2) not null default 0;
alter table public.projects add column if not exists budget numeric(16, 2) not null default 0;
alter table public.projects add column if not exists spent numeric(16, 2) not null default 0;
alter table public.projects add column if not exists start_date date;
alter table public.projects add column if not exists end_date date;
alter table public.projects add column if not exists lead text not null default '';
alter table public.projects add column if not exists notes text not null default '';
alter table public.projects add column if not exists location text not null default '';
alter table public.projects add column if not exists description text not null default '';
alter table public.projects add column if not exists latitude double precision;
alter table public.projects add column if not exists longitude double precision;
alter table public.projects add column if not exists created_at timestamptz not null default now();
alter table public.projects add column if not exists updated_at timestamptz not null default now();

alter table public.app_users add column if not exists password text not null default 'password123';
alter table public.app_users add column if not exists office text not null default '';
alter table public.app_users add column if not exists active boolean not null default true;
alter table public.app_users add column if not exists created_at timestamptz not null default now();
alter table public.app_users add column if not exists updated_at timestamptz not null default now();

alter table public.app_users add column if not exists username text not null default '';
alter table public.app_users add column if not exists name text not null default '';
alter table public.app_users add column if not exists email text;
alter table public.app_users add column if not exists role text not null default 'user';

alter table public.infrastructure add column if not exists name text not null default '';
alter table public.infrastructure add column if not exists type text not null default '';
alter table public.infrastructure add column if not exists description text not null default '';
alter table public.infrastructure add column if not exists address text not null default '';
alter table public.infrastructure add column if not exists latitude double precision;
alter table public.infrastructure add column if not exists longitude double precision;
alter table public.infrastructure add column if not exists status text not null default '';
alter table public.infrastructure add column if not exists created_at timestamptz not null default now();
alter table public.infrastructure add column if not exists updated_at timestamptz not null default now();

alter table public.activities add column if not exists name text not null default '';
alter table public.activities add column if not exists type text not null default '';
alter table public.activities add column if not exists description text not null default '';
alter table public.activities add column if not exists venue text not null default '';
alter table public.activities add column if not exists latitude double precision;
alter table public.activities add column if not exists longitude double precision;
alter table public.activities add column if not exists status text not null default '';
alter table public.activities add column if not exists created_at timestamptz not null default now();
alter table public.activities add column if not exists updated_at timestamptz not null default now();

create unique index if not exists app_users_username_lower_unique
  on public.app_users (lower(username));
create unique index if not exists app_users_email_lower_unique
  on public.app_users (lower(email))
  where email is not null;

create index if not exists projects_municipality_id_idx
  on public.projects (municipality_id);
create index if not exists projects_status_idx
  on public.projects (status);
create index if not exists projects_coordinates_idx
  on public.projects (latitude, longitude);
create index if not exists infrastructure_type_idx
  on public.infrastructure (type);
create index if not exists infrastructure_coordinates_idx
  on public.infrastructure (latitude, longitude);
create index if not exists activities_type_idx
  on public.activities (type);
create index if not exists activities_coordinates_idx
  on public.activities (latitude, longitude);

-- Automatically maintain updated_at.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists municipalities_set_updated_at on public.municipalities;
create trigger municipalities_set_updated_at
  before update on public.municipalities
  for each row execute function public.set_updated_at();

drop trigger if exists app_users_set_updated_at on public.app_users;
create trigger app_users_set_updated_at
  before update on public.app_users
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists infrastructure_set_updated_at on public.infrastructure;
create trigger infrastructure_set_updated_at
  before update on public.infrastructure
  for each row execute function public.set_updated_at();

drop trigger if exists activities_set_updated_at on public.activities;
create trigger activities_set_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

-- Cavite municipalities and their stored map centers.
insert into public.municipalities
  (id, name, short_name, kind, population, area_km2, barangays, latitude, longitude)
values
  ('alfonso', 'Alfonso', 'Alfonso', 'Municipality', 59306, 66.58, 32, 14.1383, 120.8561),
  ('amadeo', 'Amadeo', 'Amadeo', 'Municipality', 41901, 36.92, 26, 14.1695, 120.9219),
  ('bacoor', 'Bacoor', 'Bacoor', 'City', 664625, 46.17, 47, 14.4594, 120.9401),
  ('carmona', 'Carmona', 'Carmona', 'City', 106256, 29.68, 14, 14.3158, 121.0561),
  ('cavite-city', 'Cavite City', 'Cavite City', 'City', 100674, 10.89, 84, 14.4820, 120.9089),
  ('dasmarinas', 'Dasmariñas', 'Dasmariñas', 'City', 703141, 90.13, 75, 14.3270, 120.9370),
  ('general-emilio-aguinaldo', 'General Emilio Aguinaldo', 'Gen. E. Aguinaldo', 'Municipality', 23973, 42.13, 14, 14.1845, 120.7970),
  ('general-mariano-alvarez', 'General Mariano Alvarez', 'Gen. M. Alvarez', 'Municipality', 172433, 9.40, 27, 14.2983, 121.0069),
  ('general-trias', 'General Trias', 'Gen. Trias', 'City', 450583, 90.01, 33, 14.3862, 120.8805),
  ('imus', 'Imus', 'Imus', 'City', 496794, 53.15, 97, 14.4189, 120.9312),
  ('indang', 'Indang', 'Indang', 'Municipality', 68699, 74.90, 36, 14.1954, 120.8773),
  ('kawit', 'Kawit', 'Kawit', 'Municipality', 107535, 25.15, 23, 14.4441, 120.9035),
  ('magallanes', 'Magallanes', 'Magallanes', 'Municipality', 23851, 73.07, 16, 14.1876, 120.7569),
  ('maragondon', 'Maragondon', 'Maragondon', 'Municipality', 40687, 164.61, 27, 14.2737, 120.7362),
  ('mendez', 'Mendez', 'Mendez', 'Municipality', 34879, 43.27, 24, 14.1300, 120.9051),
  ('naic', 'Naic', 'Naic', 'Municipality', 160987, 75.81, 30, 14.3214, 120.7717),
  ('noveleta', 'Noveleta', 'Noveleta', 'Municipality', 49452, 16.43, 16, 14.4333, 120.8833),
  ('rosario', 'Rosario', 'Rosario', 'Municipality', 110807, 7.61, 20, 14.4151, 120.8533),
  ('silang', 'Silang', 'Silang', 'Municipality', 295644, 209.43, 64, 14.2236, 120.9741),
  ('tagaytay', 'Tagaytay', 'Tagaytay', 'City', 85330, 65.00, 34, 14.1149, 120.9635),
  ('tanza', 'Tanza', 'Tanza', 'Municipality', 312116, 78.33, 41, 14.3924, 120.8535),
  ('ternate', 'Ternate', 'Ternate', 'Municipality', 24653, 59.93, 10, 14.2859, 120.7164),
  ('trece-martires', 'Trece Martires', 'Trece Martires', 'City', 210503, 39.10, 13, 14.2794, 120.8672)
on conflict (id) do update set
  name = excluded.name,
  short_name = excluded.short_name,
  kind = excluded.kind,
  population = excluded.population,
  area_km2 = excluded.area_km2,
  barangays = excluded.barangays,
  latitude = excluded.latitude,
  longitude = excluded.longitude;

-- Enable RLS and permit the app's Supabase anon-key client.
alter table public.municipalities enable row level security;
alter table public.app_users enable row level security;
alter table public.projects enable row level security;
alter table public.infrastructure enable row level security;
alter table public.activities enable row level security;
alter table public.alert_read_status enable row level security;
alter table public.profiles enable row level security;

grant select on public.municipalities to anon, authenticated;
grant select, insert, update, delete on public.app_users to anon, authenticated;
grant select, insert, update, delete on public.projects to anon, authenticated;
grant select, insert, update, delete on public.infrastructure to anon, authenticated;
grant select, insert, update, delete on public.activities to anon, authenticated;
grant select, insert, update, delete on public.alert_read_status to anon, authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "Municipalities readable" on public.municipalities;
create policy "Municipalities readable"
  on public.municipalities for select
  to anon, authenticated
  using (true);

drop policy if exists "Users accessible to app" on public.app_users;
create policy "Users accessible to app"
  on public.app_users for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Projects accessible to app" on public.projects;
create policy "Projects accessible to app"
  on public.projects for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Infrastructure accessible to app" on public.infrastructure;
create policy "Infrastructure accessible to app"
  on public.infrastructure for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Activities accessible to app" on public.activities;
create policy "Activities accessible to app"
  on public.activities for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Alert read status accessible to app" on public.alert_read_status;
create policy "Alert read status accessible to app"
  on public.alert_read_status for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create or replace function public.create_profile_for_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_username text;
  new_full_name text;
begin
  new_username := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  new_full_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');

  insert into public.profiles (id, username, full_name, email)
  values (
    new.id,
    coalesce(new_username, split_part(new.email, '@', 1)),
    coalesce(new_full_name, new_username, split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute function public.create_profile_for_new_auth_user();
