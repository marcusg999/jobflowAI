create table if not exists public.experience_blocks (
  id           uuid        primary key default gen_random_uuid(),
  profile_id   uuid        not null references public.resume_profiles(id) on delete cascade,
  user_id      uuid        not null references public.users(id) on delete cascade,
  company      text        not null,
  title        text        not null,
  location     text        null,
  start_date   date        not null,
  end_date     date        null,                    -- null = current position
  is_current   boolean     not null default false,
  description  text        null,
  bullets      text[]      not null default '{}',
  technologies text[]      not null default '{}',
  sort_order   integer     not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists experience_blocks_profile_id_idx on public.experience_blocks (profile_id);
create index if not exists experience_blocks_user_id_idx    on public.experience_blocks (user_id);

create or replace trigger experience_blocks_set_updated_at
  before update on public.experience_blocks
  for each row execute procedure public.set_updated_at();

alter table public.experience_blocks enable row level security;

create policy "experience_blocks_all_own"
  on public.experience_blocks for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
