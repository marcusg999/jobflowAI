create table if not exists public.skills (
  id          uuid        primary key default gen_random_uuid(),
  profile_id  uuid        not null references public.resume_profiles(id) on delete cascade,
  user_id     uuid        not null references public.users(id) on delete cascade,
  name        text        not null,
  category    text        null      check (category in ('language','framework','tool','soft','domain',null)),
  proficiency text        null      check (proficiency in ('beginner','intermediate','advanced','expert',null)),
  years       integer     null,
  created_at  timestamptz not null default now()
);

create index if not exists skills_profile_id_idx      on public.skills (profile_id);
create index if not exists skills_user_id_idx         on public.skills (user_id);
create index if not exists skills_profile_id_name_idx on public.skills (profile_id, name);

alter table public.skills enable row level security;

create policy "skills_all_own"
  on public.skills for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
