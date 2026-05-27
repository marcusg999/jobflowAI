create table if not exists public.education (
  id             uuid           primary key default gen_random_uuid(),
  profile_id     uuid           not null references public.resume_profiles(id) on delete cascade,
  user_id        uuid           not null references public.users(id) on delete cascade,
  institution    text           not null,
  degree         text           null,
  field_of_study text           null,
  start_date     date           null,
  end_date       date           null,
  gpa            numeric(3,2)   null,
  honors         text[]         not null default '{}',
  sort_order     integer        not null default 0,
  created_at     timestamptz    not null default now()
);

create index if not exists education_profile_id_idx on public.education (profile_id);
create index if not exists education_user_id_idx    on public.education (user_id);

alter table public.education enable row level security;

create policy "education_all_own"
  on public.education for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
