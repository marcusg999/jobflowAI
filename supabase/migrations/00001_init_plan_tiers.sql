-- Plan tiers: defines subscription plans and their feature gates.
-- Populated by seed data only — no user mutations permitted.

create table if not exists public.plan_tiers (
  id                          uuid        primary key default gen_random_uuid(),
  name                        text        not null unique,           -- 'free' | 'pro' | 'unlimited'
  display_name                text        not null,                  -- 'Free' | 'Pro' | 'Unlimited'
  max_profiles                integer     not null,                  -- 1 | 3 | -1 (unlimited)
  max_jobs_per_day            integer     not null,                  -- daily scrape quota
  max_applications_per_month  integer     not null,                  -- doc generation quota
  stripe_price_id             text        null,                      -- Stripe Price ID (null = free tier)
  features                    jsonb       not null default '{}'::jsonb,
  -- features JSONB schema:
  -- {
  --   "multi_profile":           boolean,  -- more than 1 resume profile
  --   "google_drive":            boolean,  -- save docs to Google Drive
  --   "cron_scraping":           boolean,  -- automated daily job scraping
  --   "email_digest":            boolean,  -- daily email digest delivery
  --   "questionnaire_response":  boolean,  -- questionnaire doc generation
  --   "authenticity_iterations": number    -- max authenticity loop iterations
  -- }
  created_at                  timestamptz not null default now()
);

-- Indexes: none needed — table is tiny and fully cached client-side.

-- RLS: all authenticated users can read; no client mutations.
alter table public.plan_tiers enable row level security;

create policy "plan_tiers_select_authenticated"
  on public.plan_tiers for select
  to authenticated
  using (true);

-- Seed the three tiers.
insert into public.plan_tiers (name, display_name, max_profiles, max_jobs_per_day, max_applications_per_month, stripe_price_id, features)
values
  (
    'free',
    'Free',
    1,
    5,
    3,
    null,
    '{
      "multi_profile": false,
      "google_drive": false,
      "cron_scraping": false,
      "email_digest": false,
      "questionnaire_response": false,
      "authenticity_iterations": 1
    }'::jsonb
  ),
  (
    'pro',
    'Pro',
    3,
    50,
    30,
    null,  -- set stripe_price_id in Phase 5 once Stripe products are created
    '{
      "multi_profile": true,
      "google_drive": true,
      "cron_scraping": true,
      "email_digest": true,
      "questionnaire_response": true,
      "authenticity_iterations": 3
    }'::jsonb
  ),
  (
    'unlimited',
    'Unlimited',
    -1,
    -1,
    -1,
    null,  -- set stripe_price_id in Phase 5
    '{
      "multi_profile": true,
      "google_drive": true,
      "cron_scraping": true,
      "email_digest": true,
      "questionnaire_response": true,
      "authenticity_iterations": 3
    }'::jsonb
  )
on conflict (name) do nothing;
