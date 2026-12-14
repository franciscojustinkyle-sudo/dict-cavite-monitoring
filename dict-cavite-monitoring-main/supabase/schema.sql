create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  full_name text not null,
  email text not null,
  role text not null default 'user'
    check (role in ('admin', 'officer', 'user', 'viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

grant select on public.profiles to authenticated;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create or replace function public.create_profile_for_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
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
  );

  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_auth_user();
