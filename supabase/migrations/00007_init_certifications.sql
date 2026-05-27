create table if not exists public.certifications (
  id             uuid        primary key default gen_random_uuid(),
  profile_id     uuid        not null references public.resume_profiles(id) on delete cascade,
  user_id        uuid        not null references public.users(id) on delete cascade,
  name           text        not null,
  issuer         text        null,
  issue_date     date        null,
  expiry_date    date        null,
  credential_id  text        null,
  credential_url text        null,
  created_at     timestamptz not null default now()
);

create index if not exists certifications_profile_id_idx on public.certifications (profile_id);
create index if not exists certifications_user_id_idx    on public.certifications (user_id);

alter table public.certifications enable row level security;

create policy "certifications_all_own"
  on public.certifications for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
