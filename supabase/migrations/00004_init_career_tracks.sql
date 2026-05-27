-- Career tracks: seeded lookup table. Not user-created.

create table if not exists public.career_tracks (
  id               uuid        primary key default gen_random_uuid(),
  name             text        not null unique,      -- e.g. 'software-engineering'
  display_name     text        not null,              -- e.g. 'Software Engineering'
  description      text        null,
  icon             text        null,                  -- icon identifier for UI
  scrape_keywords  text[]      not null default '{}',
  created_at       timestamptz not null default now()
);

create index if not exists career_tracks_name_idx on public.career_tracks (name);

-- RLS: all authenticated users can read; no client mutations.
alter table public.career_tracks enable row level security;

create policy "career_tracks_select_authenticated"
  on public.career_tracks for select
  to authenticated
  using (true);

-- Add the FK from resume_profiles now that career_tracks exists.
alter table public.resume_profiles
  add constraint fk_resume_profiles_career_track
  foreign key (career_track_id)
  references public.career_tracks(id)
  on delete set null
  not valid;

-- Seed initial career tracks.
insert into public.career_tracks (name, display_name, description, scrape_keywords)
values
  ('software-engineering',   'Software Engineering',   'Software development, systems design, and engineering roles',
   '{"software engineer","backend engineer","frontend engineer","full stack","developer","SWE","SDE"}'),
  ('data-science',           'Data Science',           'Data analysis, machine learning, and AI roles',
   '{"data scientist","machine learning","ML engineer","data analyst","AI engineer","MLOps"}'),
  ('product-management',     'Product Management',     'Product strategy, roadmap, and cross-functional leadership',
   '{"product manager","PM","product owner","senior PM","director of product","CPO"}'),
  ('design',                 'Design',                 'UX/UI, visual design, and user research',
   '{"UX designer","UI designer","product designer","graphic designer","design lead","user researcher"}'),
  ('marketing',              'Marketing',              'Growth, content, brand, and demand generation',
   '{"marketing manager","growth","content strategist","brand manager","demand generation","CMO"}'),
  ('operations',             'Operations',             'Business operations, project management, and process improvement',
   '{"operations manager","program manager","chief of staff","project manager","process improvement"}'),
  ('finance',                'Finance',                'Finance, accounting, and financial planning roles',
   '{"financial analyst","FP&A","finance manager","controller","CFO","accounting","investment"}'),
  ('sales',                  'Sales',                  'Sales, business development, and account management',
   '{"sales","account executive","AE","BDR","SDR","business development","revenue","VP sales"}'),
  ('art-handling',           'Art Handling',           'Museum, gallery, art handling, and collections management',
   '{"art handler","registrar","preparator","collections","museum","gallery","curator","art installer"}')
on conflict (name) do nothing;
