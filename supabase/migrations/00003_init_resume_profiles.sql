-- Resume profiles: one per career track per user, up to plan limit.
-- Also creates the check_profile_limit trigger function (plan-aware; gracefully
-- handles the subscriptions table not yet existing in early phases).

-- Plan limit enforcement trigger
create or replace function public.check_profile_limit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_max_profiles integer;
  v_current_count integer;
begin
  -- Attempt to read limit from subscriptions + plan_tiers.
  -- If subscriptions table doesn't exist yet (Phase 1), fall through to free default.
  begin
    select pt.max_profiles into v_max_profiles
    from public.subscriptions s
    join public.plan_tiers pt on pt.id = s.plan_tier_id
    where s.user_id = new.user_id
      and s.status in ('active', 'trialing')
    limit 1;
  exception when undefined_table then
    null; -- subscriptions not created yet; fall through
  end;

  -- Default to free tier when no active subscription found.
  if v_max_profiles is null then
    select max_profiles into v_max_profiles
    from public.plan_tiers
    where name = 'free';
  end if;

  -- -1 means unlimited.
  if v_max_profiles = -1 then
    return new;
  end if;

  select count(*) into v_current_count
  from public.resume_profiles
  where user_id = new.user_id;

  if v_current_count >= v_max_profiles then
    raise exception 'profile_limit_reached'
      using errcode = 'P0001',
            hint = 'Upgrade your plan to add more resume profiles.';
  end if;

  return new;
end;
$$;

create table if not exists public.resume_profiles (
  id                  uuid        primary key default gen_random_uuid(),
  user_id             uuid        not null references public.users(id) on delete cascade,
  name                text        not null,
  career_track_id     uuid        null,          -- FK added in 00004 after career_tracks exists
  raw_resume_url      text        null,
  raw_resume_text     text        null,
  ingestion_status    text        not null default 'pending'
                      check (ingestion_status in ('pending','processing','completed','failed')),
  ingestion_error     text        null,
  headline            text        null,
  summary             text        null,
  target_roles        text[]      not null default '{}',
  target_locations    text[]      not null default '{}',
  remote_preference   text        not null default 'hybrid'
                      check (remote_preference in ('remote','hybrid','onsite')),
  years_experience    integer     null,
  is_default          boolean     not null default false,
  voice_sample        jsonb       null,
  unique_differentiators text[]   not null default '{}',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists resume_profiles_user_id_idx
  on public.resume_profiles (user_id);

create index if not exists resume_profiles_user_id_is_default_idx
  on public.resume_profiles (user_id, is_default);

-- updated_at trigger
create or replace trigger resume_profiles_set_updated_at
  before update on public.resume_profiles
  for each row execute procedure public.set_updated_at();

-- Plan limit trigger
create or replace trigger resume_profiles_check_limit
  before insert on public.resume_profiles
  for each row execute procedure public.check_profile_limit();

-- RLS
alter table public.resume_profiles enable row level security;

create policy "resume_profiles_select_own"
  on public.resume_profiles for select
  to authenticated
  using (auth.uid() = user_id);

create policy "resume_profiles_insert_own"
  on public.resume_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "resume_profiles_update_own"
  on public.resume_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "resume_profiles_delete_own"
  on public.resume_profiles for delete
  to authenticated
  using (auth.uid() = user_id);

-- Add active_profile_id FK now that resume_profiles exists
alter table public.users
  add constraint fk_users_active_profile
  foreign key (active_profile_id)
  references public.resume_profiles(id)
  on delete set null
  not valid;
