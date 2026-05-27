-- Users table: extends auth.users with application-level profile data.
-- One row per authenticated user; created automatically via trigger on auth.users insert.

create table if not exists public.users (
  id                    uuid        primary key references auth.users(id) on delete cascade,
  email                 text        not null unique,
  full_name             text        null,
  avatar_url            text        null,
  active_profile_id     uuid        null,  -- FK added in migration 00003 after resume_profiles exists
  onboarding_completed  boolean     not null default false,
  email_digest_enabled  boolean     not null default true,
  digest_frequency      text        not null default 'daily' check (digest_frequency in ('daily', 'weekly')),
  timezone              text        not null default 'UTC',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Indexes
create index if not exists users_email_idx on public.users (email);

-- RLS
alter table public.users enable row level security;

create policy "users_select_own"
  on public.users for select
  to authenticated
  using (auth.uid() = id);

create policy "users_update_own"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger: auto-create a public.users row whenever a new auth.users row is inserted.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger users_set_updated_at
  before update on public.users
  for each row execute procedure public.set_updated_at();
