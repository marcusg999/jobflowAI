The repository is essentially empty (just initialized). I have everything I need to produce the full architecture document from the spec. Let me proceed directly.

---

# JobFlow AI — Architecture Document

**Version:** 1.0
**Date:** 2026-05-26
**Status:** Pending Approval
**Author:** Architecture Review

---

## 1. Full File and Directory Structure

```
jobflowai/
├── .env.local                          # Local secrets (never committed)
├── .env.example                        # Committed template with all required keys
├── .gitignore
├── eslint.config.mjs                   # ESLint flat config (Next.js 16 default)
├── next.config.ts                      # Next.js 16 config, edge runtime declarations
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── proxy.ts                            # Supabase Auth session refresh + route protection (Next.js 16 replaces proxy.ts)
├── package.json
├── package-lock.json
│
├── app/
│   ├── layout.tsx                      # Root layout: fonts, Toaster, Providers wrapper
│   ├── page.tsx                        # Marketing landing page
│   ├── globals.css
│   │
│   ├── (auth)/
│   │   ├── layout.tsx                  # Auth shell layout (centered card)
│   │   ├── login/
│   │   │   └── page.tsx               # Email/password + OAuth login
│   │   ├── signup/
│   │   │   └── page.tsx               # Registration form
│   │   ├── confirm/
│   │   │   └── page.tsx               # Email confirmation redirect handler
│   │   └── reset-password/
│   │       └── page.tsx               # Password reset form
│   │
│   ├── (dashboard)/
│   │   ├── layout.tsx                  # Dashboard shell: sidebar, topbar, auth guard
│   │   ├── dashboard/
│   │   │   └── page.tsx               # Home: activity feed, stats cards
│   │   ├── profiles/
│   │   │   ├── page.tsx               # List all resume profiles
│   │   │   ├── new/
│   │   │   │   └── page.tsx           # Upload resume → create profile flow
│   │   │   └── [profileId]/
│   │   │       ├── page.tsx           # Profile detail view
│   │   │       ├── edit/
│   │   │       │   └── page.tsx       # Edit structured profile fields
│   │   │       └── documents/
│   │   │           └── page.tsx       # Generated docs for this profile
│   │   ├── jobs/
│   │   │   ├── page.tsx               # Job listings queue: scored, pending, archived
│   │   │   └── [jobId]/
│   │   │       └── page.tsx           # Job detail: match score, generate docs CTA
│   │   ├── applications/
│   │   │   ├── page.tsx               # All application packages, status board
│   │   │   └── [packageId]/
│   │   │       └── page.tsx           # Package detail: resume, cover letter, Q&A
│   │   ├── digests/
│   │   │   ├── page.tsx               # Digest history list
│   │   │   └── [digestId]/
│   │   │       └── page.tsx           # Digest detail with approve/reject actions
│   │   ├── settings/
│   │   │   ├── page.tsx               # Account, notifications, danger zone
│   │   │   ├── billing/
│   │   │   │   └── page.tsx           # Subscription plan, invoices, upgrade CTA
│   │   │   └── integrations/
│   │   │       └── page.tsx           # Google Drive OAuth connect/disconnect
│   │   └── onboarding/
│   │       └── page.tsx               # First-run wizard: upload resume, set preferences
│   │
│   ├── api/
│   │   ├── auth/
│   │   │   └── callback/
│   │   │       └── route.ts           # Supabase OAuth callback handler
│   │   │
│   │   ├── profiles/
│   │   │   ├── route.ts               # GET /api/profiles, POST /api/profiles
│   │   │   └── [profileId]/
│   │   │       ├── route.ts           # GET, PUT, DELETE /api/profiles/:id
│   │   │       └── ingest/
│   │   │           └── route.ts       # POST /api/profiles/:id/ingest (Claude extraction)
│   │   │
│   │   ├── resumes/
│   │   │   └── upload/
│   │   │       └── route.ts           # POST /api/resumes/upload (Supabase Storage)
│   │   │
│   │   ├── jobs/
│   │   │   ├── route.ts               # GET /api/jobs (list with filters)
│   │   │   ├── scrape/
│   │   │   │   └── route.ts           # POST /api/jobs/scrape (trigger Firecrawl)
│   │   │   └── [jobId]/
│   │   │       ├── route.ts           # GET /api/jobs/:id
│   │   │       └── score/
│   │   │           └── route.ts       # POST /api/jobs/:id/score (Claude scoring)
│   │   │
│   │   ├── applications/
│   │   │   ├── route.ts               # GET /api/applications
│   │   │   └── [packageId]/
│   │   │       ├── route.ts           # GET, PUT /api/applications/:id
│   │   │       └── generate/
│   │   │           └── route.ts       # POST /api/applications/:id/generate
│   │   │
│   │   ├── documents/
│   │   │   └── [documentId]/
│   │   │       ├── route.ts           # GET /api/documents/:id
│   │   │       ├── authenticity/
│   │   │       │   └── route.ts       # POST /api/documents/:id/authenticity
│   │   │       └── drive/
│   │   │           └── route.ts       # POST /api/documents/:id/drive (save to GDrive)
│   │   │
│   │   ├── digests/
│   │   │   ├── route.ts               # GET /api/digests
│   │   │   ├── send/
│   │   │   │   └── route.ts           # POST /api/digests/send (trigger Resend)
│   │   │   └── [digestId]/
│   │   │       ├── route.ts           # GET /api/digests/:id
│   │   │       └── approve/
│   │   │           └── route.ts       # POST /api/digests/:id/approve (token-auth)
│   │   │
│   │   ├── stripe/
│   │   │   ├── checkout/
│   │   │   │   └── route.ts           # POST /api/stripe/checkout (create session)
│   │   │   ├── portal/
│   │   │   │   └── route.ts           # POST /api/stripe/portal (billing portal)
│   │   │   └── webhooks/
│   │   │       └── route.ts           # POST /api/stripe/webhooks (Stripe events)
│   │   │
│   │   ├── google/
│   │   │   ├── auth/
│   │   │   │   └── route.ts           # GET /api/google/auth (OAuth initiation)
│   │   │   └── callback/
│   │   │       └── route.ts           # GET /api/google/callback (token exchange)
│   │   │
│   │   └── cron/
│   │       ├── scrape/
│   │       │   └── route.ts           # GET /api/cron/scrape (Vercel cron trigger)
│   │       └── digest/
│   │           └── route.ts           # GET /api/cron/digest (daily digest trigger)
│   │
│   └── digest-approve/
│       └── [token]/
│           └── page.tsx               # Public one-click approve page (no auth required)
│
├── components/
│   ├── ui/                            # shadcn/ui base components (auto-generated)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── form.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── progress.tsx
│   │   ├── select.tsx
│   │   ├── separator.tsx
│   │   ├── sheet.tsx
│   │   ├── skeleton.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── textarea.tsx
│   │   ├── toast.tsx
│   │   └── toaster.tsx
│   │
│   ├── layout/
│   │   ├── Sidebar.tsx                # Left nav: profile switcher, nav links
│   │   ├── Topbar.tsx                 # User menu, notifications bell
│   │   ├── MobileNav.tsx             # Sheet-based mobile navigation
│   │   └── Providers.tsx             # QueryClient, Zustand hydration, theme
│   │
│   ├── profiles/
│   │   ├── ProfileCard.tsx            # Summary card for profile list
│   │   ├── ProfileForm.tsx            # Structured edit form (react-hook-form)
│   │   ├── ResumeUploader.tsx         # Drag-drop zone, file validation, upload progress
│   │   ├── IngestionProgress.tsx      # Polling component for extraction status
│   │   ├── ExperienceEditor.tsx       # Add/edit/delete experience blocks
│   │   ├── EducationEditor.tsx
│   │   ├── SkillsEditor.tsx           # Tag-style skill input
│   │   └── ProfileSwitcher.tsx        # Sidebar dropdown for active profile
│   │
│   ├── jobs/
│   │   ├── JobCard.tsx                # Compact card: title, company, score badge
│   │   ├── JobList.tsx                # Virtualized list with filter/sort controls
│   │   ├── JobScoreBadge.tsx          # Color-coded score indicator
│   │   ├── JobDetail.tsx              # Full job view with generate docs CTA
│   │   ├── ScrapeForm.tsx             # URL input form for manual scrape trigger
│   │   └── JobFilters.tsx             # Filter sidebar: score range, date, status
│   │
│   ├── applications/
│   │   ├── ApplicationBoard.tsx       # Kanban-style status board
│   │   ├── ApplicationCard.tsx        # Card with status, job title, score
│   │   ├── DocumentViewer.tsx         # Side-by-side doc viewer with edit capability
│   │   ├── GenerationProgress.tsx     # Step-by-step generation status
│   │   └── AuthenticityIndicator.tsx  # Score gauge + iteration count display
│   │
│   ├── digests/
│   │   ├── DigestCard.tsx             # Digest summary card in history list
│   │   ├── DigestItemRow.tsx          # Single item in digest with approve/skip
│   │   └── DigestApproveFlow.tsx      # Public-facing approve page component
│   │
│   ├── billing/
│   │   ├── PlanCard.tsx               # Plan tier display with feature list
│   │   ├── UpgradePrompt.tsx          # Inline upsell when limit reached
│   │   ├── UsageIndicator.tsx         # Profile count vs. plan limit
│   │   └── PaywallGate.tsx            # Wraps gated UI: renders children if feature unlocked, UpgradePrompt if not
│   │
│   └── shared/
│       ├── EmptyState.tsx             # Generic empty state with CTA
│       ├── ErrorBoundary.tsx          # React error boundary wrapper
│       ├── LoadingSpinner.tsx
│       ├── ConfirmDialog.tsx          # Reusable destructive action confirm
│       └── StatusBadge.tsx            # Unified status badge variants
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  # Browser Supabase client (singleton)
│   │   ├── server.ts                  # Server Supabase client (cookies-based)
│   │   ├── admin.ts                   # Service-role client for admin ops
│   │   └── proxy.ts              # Session refresh helper for proxy.ts
│   │
│   ├── anthropic/
│   │   ├── client.ts                  # Anthropic SDK singleton
│   │   ├── prompts/
│   │   │   ├── resume-extraction.ts   # System + user prompt for profile extraction
│   │   │   ├── job-scoring.ts         # Prompt for match scoring + rationale
│   │   │   ├── resume-generation.ts   # Prompt for tailored resume
│   │   │   ├── cover-letter.ts        # Prompt for cover letter generation
│   │   │   ├── questionnaire.ts       # Prompt for Q&A response generation
│   │   │   └── authenticity-check.ts  # Prompt for AI-detection scoring
│   │   └── parsers/
│   │       ├── extraction-parser.ts   # Parse Claude JSON → ProfileExtraction type
│   │       ├── scoring-parser.ts      # Parse scoring response → JobScore type
│   │       └── document-parser.ts     # Parse generation response → DocumentContent
│   │
│   ├── firecrawl/
│   │   ├── client.ts                  # Firecrawl SDK/REST client wrapper
│   │   ├── scraper.ts                 # Job URL scraping with retry logic
│   │   └── parser.ts                  # Raw scraped content → JobListing structure
│   │
│   ├── resend/
│   │   ├── client.ts                  # Resend client singleton
│   │   └── templates/
│   │       ├── digest-email.tsx       # React Email template for digest
│   │       └── welcome-email.tsx      # Onboarding welcome email
│   │
│   ├── google/
│   │   ├── auth.ts                    # OAuth2 flow helpers, token refresh
│   │   ├── drive.ts                   # Drive API: create, update, share file
│   │   └── token-store.ts             # Encrypted token read/write via Supabase
│   │
│   ├── stripe/
│   │   ├── client.ts                  # Stripe SDK singleton
│   │   ├── plans.ts                   # Plan tier definitions (profile limits, features)
│   │   └── webhooks.ts                # Webhook event handler dispatch
│   │
│   ├── documents/
│   │   ├── pdf-parser.ts              # PDF → raw text extraction (pdf-parse)
│   │   ├── docx-parser.ts             # DOCX → raw text extraction (mammoth)
│   │   └── document-assembler.ts      # Structured data → formatted markdown/HTML
│   │
│   ├── queue/
│   │   ├── job-scrape-queue.ts        # In-process async queue (p-queue) for scraping
│   │   └── generation-queue.ts        # Concurrency-limited generation runner
│   │
│   ├── auth/
│   │   ├── session.ts                 # Server-side session helpers
│   │   ├── guards.ts                  # Route protection helpers (auth required, ownership checks)
│   │   └── paywall.ts                 # requireFeature(featureKey) — server-side gate for API routes; returns 403 with upgrade_required payload if feature not on user's plan
│   │
│   └── utils/
│       ├── cn.ts                      # clsx + tailwind-merge utility
│       ├── format.ts                  # Date, currency, score formatters
│       ├── validate.ts                # Zod schemas for API request validation
│       └── errors.ts                  # Typed error classes and HTTP error helpers
│
├── types/
│   ├── database.ts                    # Supabase-generated DB types (auto-generated)
│   ├── profiles.ts                    # ResumeProfile, ExperienceBlock, Education, etc.
│   ├── jobs.ts                        # JobListing, JobScore, ScrapeRequest
│   ├── applications.ts                # ApplicationPackage, GeneratedDocument
│   ├── digests.ts                     # EmailDigest, DigestItem, ApproveToken
│   ├── billing.ts                     # Subscription, PlanTier, StripeEvent
│   ├── google.ts                      # GoogleToken, DriveFile
│   └── api.ts                         # Shared API request/response shapes
│
├── hooks/
│   ├── useProfile.ts                  # Fetch/mutate active profile (React Query)
│   ├── useProfiles.ts                 # List all profiles for user
│   ├── useJobs.ts                     # Job listings with filter state
│   ├── useApplications.ts             # Application packages list/detail
│   ├── useDigests.ts                  # Digest history
│   ├── useSubscription.ts             # Current plan, limits, upgrade CTA logic
│   ├── useIngestionStatus.ts          # Poll ingestion status with backoff
│   ├── useGenerationStatus.ts         # Poll document generation status
│   └── useGoogleDrive.ts              # Drive connection status, trigger save
│
├── stores/
│   ├── profile-store.ts               # Zustand: active profile ID, switcher state
│   ├── ui-store.ts                    # Zustand: sidebar open, modal states
│   └── onboarding-store.ts            # Zustand: onboarding step, wizard state
│
├── supabase/
│   ├── config.toml                    # Local Supabase dev config
│   ├── seed.sql                       # Seed data for local development
│   └── migrations/
│       ├── 00001_init_plan_tiers.sql
│       ├── 00002_init_users.sql
│       ├── 00003_init_resume_profiles.sql
│       ├── 00004_init_career_tracks.sql
│       ├── 00005_init_experience_blocks.sql
│       ├── 00006_init_education.sql
│       ├── 00007_init_certifications.sql
│       ├── 00008_init_skills.sql
│       ├── 00009_init_job_listings.sql
│       ├── 00010_init_application_packages.sql
│       ├── 00011_init_generated_documents.sql
│       ├── 00012_init_authenticity_scores.sql
│       ├── 00013_init_email_digests.sql
│       ├── 00014_init_digest_items.sql
│       ├── 00015_init_subscriptions.sql
│       ├── 00016_init_google_tokens.sql
│       └── 00017_rls_policies.sql
│
├── public/
│   ├── favicon.ico
│   ├── logo.svg
│   └── og-image.png
│
└── vercel.json                         # Cron job definitions, function config
```

---

## 2. Database Schema

All tables live in the `public` schema unless noted. Supabase Auth manages `auth.users` directly; the `users` table extends it.

### Table: `plan_tiers`

Defines available subscription plans. Populated by seed data, not user-editable.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| name | `text` | NO | — | UNIQUE, e.g. 'free', 'pro', 'unlimited' |
| display_name | `text` | NO | — | e.g. 'Free', 'Pro', 'Unlimited' |
| max_profiles | `integer` | NO | — | 1, 3, or -1 (unlimited) |
| max_jobs_per_day | `integer` | NO | — | Scrape quota per day |
| max_applications_per_month | `integer` | NO | — | Doc generation quota |
| stripe_price_id | `text` | YES | NULL | Stripe Price ID for this tier |
| features | `jsonb` | NO | `'{}'` | Feature flags as JSON |
| created_at | `timestamptz` | NO | `now()` | |

**`features` JSONB schema** (the canonical paywall definition — evaluated at runtime by `lib/auth/paywall.ts`):
```json
{
  "multi_profile":              boolean,  // more than 1 resume profile
  "google_drive":               boolean,  // save docs to Google Drive
  "cron_scraping":              boolean,  // automated daily job scraping
  "email_digest":               boolean,  // daily email digest delivery
  "questionnaire_response":     boolean,  // questionnaire doc generation
  "authenticity_iterations":    number    // max authenticity loop iterations (1 = free, 3 = paid)
}
```

Adding a new paywalled feature in the future requires only: (1) add a key to this JSONB seed, (2) call `requireFeature('new_key')` in the relevant API route, (3) wrap the relevant UI in `<PaywallGate feature="new_key">`. No schema migrations needed.

**Indexes:** None beyond primary key. This table is tiny and fully cached.

**RLS:** No RLS. All authenticated users can SELECT. No user can INSERT/UPDATE/DELETE.

---

### Table: `users`

Extends `auth.users`. One row per authenticated user.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | — | PRIMARY KEY, FK → `auth.users(id)` ON DELETE CASCADE |
| email | `text` | NO | — | UNIQUE |
| full_name | `text` | YES | NULL | |
| avatar_url | `text` | YES | NULL | |
| active_profile_id | `uuid` | YES | NULL | FK → `resume_profiles(id)` ON DELETE SET NULL |
| onboarding_completed | `boolean` | NO | `false` | |
| email_digest_enabled | `boolean` | NO | `true` | |
| digest_frequency | `text` | NO | `'daily'` | CHECK IN ('daily','weekly') |
| timezone | `text` | NO | `'UTC'` | IANA timezone string |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `users_email_idx` ON `(email)` — used by auth lookups and admin queries

**RLS:**
- SELECT: `auth.uid() = id`
- INSERT: Triggered by `handle_new_user` function on `auth.users` insert (service role)
- UPDATE: `auth.uid() = id`
- DELETE: Not permitted via RLS

---

### Table: `resume_profiles`

One row per career profile. A user may own multiple profiles up to their plan limit.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| name | `text` | NO | — | User-given label, e.g. "Software Engineer" |
| career_track_id | `uuid` | YES | NULL | FK → `career_tracks(id)` ON DELETE SET NULL |
| raw_resume_url | `text` | YES | NULL | Supabase Storage URL |
| raw_resume_text | `text` | YES | NULL | Extracted text for Claude |
| ingestion_status | `text` | NO | `'pending'` | CHECK IN ('pending','processing','completed','failed') |
| ingestion_error | `text` | YES | NULL | Error message if failed |
| headline | `text` | YES | NULL | Extracted professional headline |
| summary | `text` | YES | NULL | Extracted professional summary |
| target_roles | `text[]` | NO | `'{}'` | Array of desired job titles |
| target_locations | `text[]` | NO | `'{}'` | Array of preferred locations |
| remote_preference | `text` | NO | `'hybrid'` | CHECK IN ('remote','hybrid','onsite') |
| years_experience | `integer` | YES | NULL | Computed from experience blocks |
| is_default | `boolean` | NO | `false` | One default profile per user |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `resume_profiles_user_id_idx` ON `(user_id)` — profile list queries
- `resume_profiles_user_id_is_default_idx` ON `(user_id, is_default)` — fast default lookup

**RLS:**
- SELECT: `auth.uid() = user_id`
- INSERT: `auth.uid() = user_id` AND plan limit enforced via DB function `check_profile_limit()`
- UPDATE: `auth.uid() = user_id`
- DELETE: `auth.uid() = user_id`

---

### Table: `career_tracks`

Lookup table for industry/role tracks. Seeded, not user-created.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| name | `text` | NO | — | UNIQUE, e.g. 'software-engineering' |
| display_name | `text` | NO | — | e.g. 'Software Engineering' |
| description | `text` | YES | NULL | |
| icon | `text` | YES | NULL | Icon identifier for UI |
| scrape_keywords | `text[]` | NO | `'{}'` | Default keywords for job scraping |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `career_tracks_name_idx` ON `(name)` — lookup by slug

**RLS:** No RLS. All authenticated users can SELECT. No mutations via client.

---

### Table: `experience_blocks`

Each row is one job held by the user, extracted from their resume.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| profile_id | `uuid` | NO | — | FK → `resume_profiles(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| company | `text` | NO | — | |
| title | `text` | NO | — | |
| location | `text` | YES | NULL | |
| start_date | `date` | NO | — | |
| end_date | `date` | YES | NULL | NULL = current position |
| is_current | `boolean` | NO | `false` | |
| description | `text` | YES | NULL | Raw description block |
| bullets | `text[]` | NO | `'{}'` | Extracted achievement bullets |
| technologies | `text[]` | NO | `'{}'` | Tech stack for this role |
| sort_order | `integer` | NO | `0` | Display order |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `experience_blocks_profile_id_idx` ON `(profile_id)` — join from profile
- `experience_blocks_user_id_idx` ON `(user_id)` — RLS fast path

**RLS:**
- All operations: `auth.uid() = user_id`

---

### Table: `education`

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| profile_id | `uuid` | NO | — | FK → `resume_profiles(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| institution | `text` | NO | — | |
| degree | `text` | YES | NULL | e.g. 'Bachelor of Science' |
| field_of_study | `text` | YES | NULL | |
| start_date | `date` | YES | NULL | |
| end_date | `date` | YES | NULL | |
| gpa | `numeric(3,2)` | YES | NULL | |
| honors | `text[]` | NO | `'{}'` | |
| sort_order | `integer` | NO | `0` | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `education_profile_id_idx` ON `(profile_id)`
- `education_user_id_idx` ON `(user_id)`

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `certifications`

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| profile_id | `uuid` | NO | — | FK → `resume_profiles(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| name | `text` | NO | — | |
| issuer | `text` | YES | NULL | |
| issue_date | `date` | YES | NULL | |
| expiry_date | `date` | YES | NULL | |
| credential_id | `text` | YES | NULL | |
| credential_url | `text` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `certifications_profile_id_idx` ON `(profile_id)`
- `certifications_user_id_idx` ON `(user_id)`

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `skills`

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| profile_id | `uuid` | NO | — | FK → `resume_profiles(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| name | `text` | NO | — | |
| category | `text` | YES | NULL | e.g. 'language', 'framework', 'tool', 'soft' |
| proficiency | `text` | YES | NULL | CHECK IN ('beginner','intermediate','advanced','expert') |
| years | `integer` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `skills_profile_id_idx` ON `(profile_id)`
- `skills_user_id_idx` ON `(user_id)`
- `skills_profile_id_name_idx` ON `(profile_id, name)` — dedup check on insert

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `job_listings`

One row per unique scraped or manually-added job. Jobs are global — not per-user — but scores are stored separately per profile.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| source_url | `text` | NO | — | UNIQUE — prevents duplicate scrapes |
| title | `text` | NO | — | |
| company | `text` | NO | — | |
| location | `text` | YES | NULL | |
| is_remote | `boolean` | NO | `false` | |
| salary_min | `integer` | YES | NULL | |
| salary_max | `integer` | YES | NULL | |
| salary_currency | `text` | YES | NULL | DEFAULT 'USD' |
| description_raw | `text` | YES | NULL | Full scraped text |
| description_structured | `jsonb` | YES | NULL | Claude-parsed structure |
| requirements | `text[]` | NO | `'{}'` | Extracted must-have requirements |
| nice_to_haves | `text[]` | NO | `'{}'` | Extracted nice-to-have requirements |
| technologies | `text[]` | NO | `'{}'` | Tech stack mentioned |
| employment_type | `text` | YES | NULL | CHECK IN ('full-time','part-time','contract','internship') |
| experience_level | `text` | YES | NULL | CHECK IN ('entry','mid','senior','lead','executive') |
| scrape_status | `text` | NO | `'pending'` | CHECK IN ('pending','scraped','failed') |
| scraped_at | `timestamptz` | YES | NULL | |
| scraped_by_user_id | `uuid` | YES | NULL | FK → `users(id)` ON DELETE SET NULL |
| posted_at | `timestamptz` | YES | NULL | |
| expires_at | `timestamptz` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `job_listings_source_url_idx` ON `(source_url)` UNIQUE — dedup scrapes
- `job_listings_scraped_by_user_id_idx` ON `(scraped_by_user_id)` — user's scrape history
- `job_listings_technologies_idx` ON USING GIN `(technologies)` — filter by tech
- `job_listings_created_at_idx` ON `(created_at DESC)` — default sort

**RLS:**
- SELECT: Any authenticated user can read all job listings (they are shared)
- INSERT: Any authenticated user (restricted via application logic to their scrape quota)
- UPDATE: `auth.uid() = scraped_by_user_id` OR service role
- DELETE: Service role only

---

### Table: `application_packages`

One row per (profile, job) pairing where the user initiates document generation.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| profile_id | `uuid` | NO | — | FK → `resume_profiles(id)` ON DELETE CASCADE |
| job_listing_id | `uuid` | NO | — | FK → `job_listings(id)` ON DELETE CASCADE |
| match_score | `numeric(5,2)` | YES | NULL | 0–100 score from Claude |
| match_rationale | `text` | YES | NULL | Claude explanation |
| status | `text` | NO | `'scored'` | CHECK IN ('scored','generating','generated','approved','applied','rejected','archived') |
| generation_started_at | `timestamptz` | YES | NULL | |
| generation_completed_at | `timestamptz` | YES | NULL | |
| drive_folder_id | `text` | YES | NULL | GDrive folder containing docs |
| notes | `text` | YES | NULL | User notes |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `application_packages_user_id_idx` ON `(user_id)` — user's package list
- `application_packages_profile_id_idx` ON `(profile_id)` — profile's packages
- `application_packages_job_listing_id_idx` ON `(job_listing_id)` — job's packages
- `application_packages_user_id_status_idx` ON `(user_id, status)` — filtered views
- UNIQUE ON `(profile_id, job_listing_id)` — prevent duplicate packages

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `generated_documents`

One row per document within an application package.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| package_id | `uuid` | NO | — | FK → `application_packages(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| document_type | `text` | NO | — | CHECK IN ('resume','cover_letter','questionnaire_response') |
| content_markdown | `text` | YES | NULL | Generated content |
| content_html | `text` | YES | NULL | Rendered HTML |
| generation_status | `text` | NO | `'pending'` | CHECK IN ('pending','generating','completed','failed') |
| generation_model | `text` | YES | NULL | e.g. 'claude-sonnet-4-6' |
| prompt_tokens | `integer` | YES | NULL | Cost tracking |
| completion_tokens | `integer` | YES | NULL | Cost tracking |
| final_authenticity_score | `numeric(4,2)` | YES | NULL | Last authenticity score (0–10, higher = more human) |
| authenticity_passed | `boolean` | YES | NULL | Whether score met threshold |
| iteration_count | `integer` | NO | `0` | How many authenticity re-runs |
| drive_file_id | `text` | YES | NULL | GDrive file ID |
| drive_file_url | `text` | YES | NULL | GDrive shareable URL |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `generated_documents_package_id_idx` ON `(package_id)` — docs for a package
- `generated_documents_user_id_idx` ON `(user_id)` — RLS fast path
- `generated_documents_package_id_type_idx` ON `(package_id, document_type)` — fetch specific doc type

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `authenticity_scores`

Audit log of every authenticity check run. Multiple rows per document.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| document_id | `uuid` | NO | — | FK → `generated_documents(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| iteration | `integer` | NO | — | 1-indexed attempt number |
| score | `numeric(4,2)` | NO | — | 0–10 |
| score_breakdown | `jsonb` | NO | `'{}'` | Dimension scores: tone, vocabulary, sentence_variety, etc. |
| feedback | `text` | YES | NULL | Claude's explanation of what reads as AI |
| rewrite_instructions | `text` | YES | NULL | Instructions passed to next generation |
| passed | `boolean` | NO | — | score >= threshold |
| model | `text` | NO | — | Model used for this check |
| prompt_tokens | `integer` | YES | NULL | |
| completion_tokens | `integer` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `authenticity_scores_document_id_idx` ON `(document_id)` — audit trail per doc
- `authenticity_scores_user_id_idx` ON `(user_id)` — RLS fast path

**RLS:** SELECT/INSERT: `auth.uid() = user_id`. No UPDATE/DELETE.

---

### Table: `email_digests`

One row per digest batch sent to a user.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| status | `text` | NO | `'pending'` | CHECK IN ('pending','sent','failed') |
| sent_at | `timestamptz` | YES | NULL | |
| resend_message_id | `text` | YES | NULL | Resend's returned message ID |
| subject | `text` | YES | NULL | |
| item_count | `integer` | NO | `0` | |
| approve_token | `text` | NO | `gen_random_uuid()::text` | URL-safe token for one-click approval |
| token_expires_at | `timestamptz` | NO | `now() + interval '7 days'` | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `email_digests_user_id_idx` ON `(user_id)` — user's digest history
- `email_digests_approve_token_idx` ON `(approve_token)` UNIQUE — token lookup for one-click

**RLS:**
- SELECT/UPDATE: `auth.uid() = user_id`
- The approve route uses service role to validate token without user session

---

### Table: `digest_items`

Individual application package items within a digest.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| digest_id | `uuid` | NO | — | FK → `email_digests(id)` ON DELETE CASCADE |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE |
| package_id | `uuid` | NO | — | FK → `application_packages(id)` ON DELETE CASCADE |
| action | `text` | YES | NULL | CHECK IN ('approved','skipped','pending') DEFAULT 'pending' |
| actioned_at | `timestamptz` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `digest_items_digest_id_idx` ON `(digest_id)` — items in a digest
- `digest_items_user_id_idx` ON `(user_id)` — RLS fast path
- `digest_items_package_id_idx` ON `(package_id)` — find digest item for a package

**RLS:** All operations: `auth.uid() = user_id`

---

### Table: `subscriptions`

Mirrors Stripe subscription state. Kept in sync via webhooks.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE, UNIQUE |
| plan_tier_id | `uuid` | NO | — | FK → `plan_tiers(id)` |
| stripe_customer_id | `text` | NO | — | UNIQUE |
| stripe_subscription_id | `text` | YES | NULL | UNIQUE — NULL if on free plan |
| stripe_price_id | `text` | YES | NULL | |
| status | `text` | NO | `'active'` | CHECK IN ('active','past_due','canceled','trialing','incomplete') |
| current_period_start | `timestamptz` | YES | NULL | |
| current_period_end | `timestamptz` | YES | NULL | |
| cancel_at_period_end | `boolean` | NO | `false` | |
| canceled_at | `timestamptz` | YES | NULL | |
| trial_end | `timestamptz` | YES | NULL | |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `subscriptions_user_id_idx` ON `(user_id)` UNIQUE — one subscription per user
- `subscriptions_stripe_customer_id_idx` ON `(stripe_customer_id)` — webhook lookup
- `subscriptions_stripe_subscription_id_idx` ON `(stripe_subscription_id)` — webhook lookup

**RLS:**
- SELECT: `auth.uid() = user_id`
- INSERT/UPDATE: Service role only (webhooks)
- DELETE: Service role only

---

### Table: `google_tokens`

Stores encrypted OAuth tokens for Google Drive per user.

| Column | Type | Nullable | Default | Constraints |
|---|---|---|---|---|
| id | `uuid` | NO | `gen_random_uuid()` | PRIMARY KEY |
| user_id | `uuid` | NO | — | FK → `users(id)` ON DELETE CASCADE, UNIQUE |
| access_token_encrypted | `text` | NO | — | AES-256 encrypted via `pgsodium` |
| refresh_token_encrypted | `text` | NO | — | |
| token_type | `text` | NO | `'Bearer'` | |
| scope | `text` | NO | — | Space-separated granted scopes |
| expiry_date | `bigint` | NO | — | Unix ms timestamp |
| created_at | `timestamptz` | NO | `now()` | |
| updated_at | `timestamptz` | NO | `now()` | |

**Indexes:**
- `google_tokens_user_id_idx` ON `(user_id)` UNIQUE

**RLS:**
- SELECT/UPDATE: `auth.uid() = user_id`
- INSERT/DELETE: `auth.uid() = user_id`
- Tokens are further encrypted at rest; service role is required for decryption

---

## 3. API Routes

All routes under `/app/api/` require `Authorization: Bearer <supabase_jwt>` via the `createServerClient` from `@supabase/ssr` reading from cookies, unless marked **[public]** or **[cron]**.

---

### `POST /api/resumes/upload`

**Auth:** Required

**Request:** `multipart/form-data`
```
file: File          (PDF or DOCX, max 10MB)
profile_name: string
career_track_id?: string
```

**Response:**
```typescript
{
  profile_id: string
  raw_resume_url: string
  status: 'pending'
}
```

**Side Effects:**
1. Validates file type and size
2. Uploads file to Supabase Storage bucket `resumes/{user_id}/{uuid}.{ext}`
3. Creates `resume_profiles` row with `ingestion_status: 'pending'`
4. Returns profile_id for client to poll ingestion status

**Error Cases:**
- `400` — invalid file type, file too large
- `403` — profile count would exceed plan limit
- `500` — storage upload failure

---

### `POST /api/profiles/:id/ingest`

**Auth:** Required

**Request:** `{}`  (no body — profile_id in path)

**Response:**
```typescript
{
  profile_id: string
  ingestion_status: 'processing'
}
```

**Side Effects:**
1. Reads `raw_resume_url` from DB, fetches file from Supabase Storage
2. Extracts text via `pdf-parser` or `docx-parser`
3. Updates `resume_profiles.raw_resume_text`
4. Sets `ingestion_status: 'processing'`
5. Calls Claude API with `resume-extraction` prompt
6. Parses structured response via `extraction-parser`
7. Bulk-inserts into `experience_blocks`, `education`, `certifications`, `skills`
8. Updates `resume_profiles` with `headline`, `summary`, `ingestion_status: 'completed'`
9. On any error: sets `ingestion_status: 'failed'`, writes `ingestion_error`

**Error Cases:**
- `404` — profile not found or not owned by caller
- `409` — ingestion already in progress
- `502` — Claude API error
- `500` — parse failure

**Note:** This route runs on Node runtime (not Edge) due to file parsing dependencies.

---

### `GET /api/profiles`

**Auth:** Required

**Query Params:**
```typescript
{
  include_stats?: boolean  // include counts of jobs, applications
}
```

**Response:**
```typescript
{
  profiles: ResumeProfile[]
  total: number
  plan_limit: number
}
```

**Side Effects:** None (read-only)

---

### `GET /api/profiles/:id`

**Auth:** Required

**Response:**
```typescript
{
  profile: ResumeProfile
  experience: ExperienceBlock[]
  education: Education[]
  certifications: Certification[]
  skills: Skill[]
}
```

**Side Effects:** None

**Error Cases:** `404` if profile not found or not owned

---

### `PUT /api/profiles/:id`

**Auth:** Required

**Request:**
```typescript
{
  name?: string
  headline?: string
  summary?: string
  target_roles?: string[]
  target_locations?: string[]
  remote_preference?: 'remote' | 'hybrid' | 'onsite'
  career_track_id?: string
  is_default?: boolean
}
```

**Response:** `{ profile: ResumeProfile }`

**Side Effects:**
1. Updates `resume_profiles` row
2. If `is_default: true`, sets all other profiles for this user to `is_default: false`

---

### `DELETE /api/profiles/:id`

**Auth:** Required

**Response:** `{ success: true }`

**Side Effects:**
1. Deletes profile (cascades to experience, education, certifications, skills)
2. Deletes raw resume file from Supabase Storage
3. If deleted profile was `active_profile_id`, clears that FK on `users`

---

### `POST /api/jobs/scrape`

**Auth:** Required

**Request:**
```typescript
{
  urls: string[]              // 1–10 job posting URLs
  profile_id: string          // which profile to score against
  auto_score: boolean         // if true, trigger scoring after scrape
}
```

**Response:**
```typescript
{
  job_ids: string[]
  queued: number
  skipped: number             // already-scraped URLs
}
```

**Side Effects:**
1. Deduplicates against `job_listings.source_url`
2. Creates `job_listings` rows with `scrape_status: 'pending'`
3. Enqueues each URL to Firecrawl scrape API
4. On each Firecrawl response: updates `description_raw`, calls Claude to parse structure, sets `scrape_status: 'scraped'`
5. If `auto_score`: enqueues scoring job for each listing × profile

**Error Cases:**
- `400` — no URLs provided or URLs invalid
- `403` — daily scrape quota exceeded for plan
- `502` — Firecrawl API error

---

### `GET /api/jobs`

**Auth:** Required

**Query Params:**
```typescript
{
  profile_id?: string
  min_score?: number
  status?: 'scored' | 'generating' | 'applied' | 'archived'
  employment_type?: string
  is_remote?: boolean
  page?: number              // default 1
  limit?: number             // default 20, max 50
}
```

**Response:**
```typescript
{
  jobs: (JobListing & { match_score?: number, package_id?: string })[]
  total: number
  page: number
}
```

**Side Effects:** None (read-only, joins with `application_packages` for scores)

---

### `POST /api/jobs/:id/score`

**Auth:** Required

**Request:**
```typescript
{
  profile_id: string
}
```

**Response:**
```typescript
{
  package_id: string
  match_score: number
  match_rationale: string
}
```

**Side Effects:**
1. Reads job listing and full profile (experience, skills, education)
2. Calls Claude API with `job-scoring` prompt
3. Creates or updates `application_packages` row with score and rationale

**Error Cases:**
- `404` — job or profile not found
- `409` — package already exists (returns existing)
- `502` — Claude API error

---

### `POST /api/applications/:id/generate`

**Auth:** Required

**Request:**
```typescript
{
  document_types: ('resume' | 'cover_letter' | 'questionnaire_response')[]
  questionnaire_questions?: string[]   // required if questionnaire_response included
  style_preferences?: {
    tone: 'formal' | 'conversational' | 'enthusiastic'
    length: 'concise' | 'standard' | 'detailed'
  }
}
```

**Response:**
```typescript
{
  document_ids: string[]
  generation_status: 'generating'
}
```

**Side Effects:**
1. Creates `generated_documents` rows with `generation_status: 'pending'`
2. Sets `application_packages.status: 'generating'`
3. For each document type, calls Claude API with appropriate prompt
4. Runs authenticity scoring loop (max 3 iterations per document)
5. Updates document content on each iteration
6. On completion: sets `generation_status: 'completed'`, updates final scores
7. Sets `application_packages.status: 'generated'`

**Note:** This is the heaviest route. Runs on Node runtime with 300s timeout configured in `vercel.json`.

---

### `POST /api/documents/:id/authenticity`

**Auth:** Required

**Request:**
```typescript
{
  force_retry?: boolean    // bypass iteration cap for manual retry
}
```

**Response:**
```typescript
{
  score: number
  passed: boolean
  feedback: string
  iteration: number
}
```

**Side Effects:**
1. Reads document content
2. Calls Claude with `authenticity-check` prompt
3. Inserts row into `authenticity_scores`
4. Updates `generated_documents.final_authenticity_score`, `authenticity_passed`, `iteration_count`
5. If not passed and `iteration < MAX_ITERATIONS`: re-generates document with feedback injected

---

### `POST /api/documents/:id/drive`

**Auth:** Required

**Request:** `{}` (no body)

**Response:**
```typescript
{
  drive_file_id: string
  drive_file_url: string
}
```

**Side Effects:**
1. Reads `google_tokens` for user, refreshes if expired
2. Ensures GDrive folder exists (creates `JobFlow AI/{company}/{role}` hierarchy)
3. Creates Google Doc from `content_html`
4. Updates `generated_documents.drive_file_id` and `drive_file_url`
5. Updates `application_packages.drive_folder_id` if not set

---

### `POST /api/digests/send`

**Auth:** Required (or service role from cron)

**Request:**
```typescript
{
  user_id?: string          // omit = current user; provide = admin/cron send
  package_ids?: string[]   // omit = all 'generated' packages since last digest
}
```

**Response:**
```typescript
{
  digest_id: string
  item_count: number
  message_id: string
}
```

**Side Effects:**
1. Creates `email_digests` row with `approve_token`
2. Creates `digest_items` rows for each package
3. Renders `digest-email.tsx` React Email template
4. Sends via Resend API
5. Updates `email_digests.status: 'sent'`, `sent_at`, `resend_message_id`

---

### `POST /api/digests/:id/approve` [public — token auth]

**Auth:** Token-based (no session required)

**Request:**
```typescript
{
  token: string             // approve_token from email link
  action: 'approve' | 'skip'
  item_ids?: string[]       // omit = act on all items
}
```

**Response:**
```typescript
{
  approved: number
  skipped: number
}
```

**Side Effects:**
1. Validates `approve_token` against `email_digests`, checks `token_expires_at`
2. Updates `digest_items.action` and `actioned_at`
3. For approved items: updates `application_packages.status: 'approved'`
4. Uses service-role client (no user session required)

---

### `POST /api/stripe/checkout`

**Auth:** Required

**Request:**
```typescript
{
  price_id: string
  success_url: string
  cancel_url: string
}
```

**Response:** `{ checkout_url: string }`

**Side Effects:**
1. Creates or retrieves Stripe Customer for user
2. Creates Stripe Checkout Session
3. Returns redirect URL

---

### `POST /api/stripe/portal`

**Auth:** Required

**Response:** `{ portal_url: string }`

**Side Effects:** Creates Stripe Billing Portal session for existing customer

---

### `POST /api/stripe/webhooks` [public — Stripe signature]

**Auth:** Stripe webhook signature (no user session)

**Request:** Raw Stripe event body

**Response:** `{ received: true }`

**Side Effects (by event type):**
- `customer.subscription.created/updated` → upsert `subscriptions` row, update `plan_tier_id`
- `customer.subscription.deleted` → set `status: 'canceled'`, revert to free tier
- `invoice.payment_failed` → set `status: 'past_due'`
- `checkout.session.completed` → link Stripe customer to user, create subscription row

---

### `GET /api/google/auth`

**Auth:** Required

**Response:** Redirect to Google OAuth2 consent screen

**Side Effects:**
1. Generates OAuth state parameter (stores in Supabase session/cookie)
2. Redirects to `accounts.google.com/o/oauth2/v2/auth` with scopes: `drive.file`, `drive.metadata.readonly`

---

### `GET /api/google/callback`

**Auth:** Required (state validation)

**Query Params:** `{ code: string, state: string }`

**Response:** Redirect to `/settings/integrations`

**Side Effects:**
1. Validates state parameter
2. Exchanges code for access + refresh tokens via Google Token endpoint
3. Encrypts tokens using `pgsodium`
4. Upserts `google_tokens` row

---

### `GET /api/cron/scrape` [cron]

**Auth:** `CRON_SECRET` header validation

**Response:** `{ users_processed: number, jobs_queued: number }`

**Side Effects:**
1. Queries all users with active subscriptions and `email_digest_enabled: true`
2. For each user's active profile, calls Firecrawl with their `career_tracks.scrape_keywords`
3. Deduplicates, stores new jobs, triggers scoring
4. **Rate-limited:** processes max 10 users per invocation

---

### `GET /api/cron/digest` [cron]

**Auth:** `CRON_SECRET` header validation

**Response:** `{ digests_sent: number }`

**Side Effects:**
1. Finds users where `email_digest_enabled: true` and digest not sent today
2. Finds all `application_packages` with `status: 'generated'` for each user since last digest
3. Calls `POST /api/digests/send` per eligible user
4. **Rate-limited:** max 50 emails per invocation (Resend daily quota safety)

---

## 4. Core Workflow Sequences

### Workflow A — Resume Upload → Ingestion → Profile Creation

**Trigger:** User drops a PDF/DOCX file onto `ResumeUploader` component on `/profiles/new`

**Step 1 — File Validation (Client)**
- System: Browser
- What happens: `ResumeUploader` validates MIME type (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`) and file size (max 10MB) before upload
- Data written: None
- Next: POST to `/api/resumes/upload`

**Step 2 — Storage Upload (API Route)**
- System: `POST /api/resumes/upload` (Node runtime)
- What happens: Supabase SDK uploads file to `resumes/{user_id}/{uuid}.pdf` in Supabase Storage; validates plan profile limit via `check_profile_limit()` DB function
- External API: Supabase Storage
- Data written: File in Supabase Storage bucket; `resume_profiles` row created with `ingestion_status: 'pending'`
- Returns: `{ profile_id, raw_resume_url }`
- Next: Client redirects to `/profiles/new?profile_id={id}&step=ingesting`, triggers ingestion

**Step 3 — Ingestion Trigger (API Route)**
- System: `POST /api/profiles/:id/ingest` (Node runtime)
- What happens: Route is called by client immediately after upload returns
- Data read: `resume_profiles.raw_resume_url`
- Data written: `ingestion_status: 'processing'`
- Next: Fetch and parse file

**Step 4 — File Parsing (API Route, continued)**
- System: `lib/documents/pdf-parser.ts` or `docx-parser.ts`
- What happens: File is fetched from Supabase Storage via signed URL, converted to raw text using `pdf-parse` (for PDF) or `mammoth` (for DOCX)
- Data written: `resume_profiles.raw_resume_text`
- External API: None
- Error path: If parse fails, set `ingestion_status: 'failed'`; client shows retry option
- Next: Claude extraction

**Step 5 — Claude Profile Extraction (API Route, continued)**
- System: `lib/anthropic/prompts/resume-extraction.ts`
- What happens: Raw text is sent to Claude with a structured extraction prompt requesting JSON output containing `headline`, `summary`, `experience_blocks[]`, `education[]`, `certifications[]`, `skills[]`, `target_roles[]`
- External API: Anthropic Claude API (`claude-sonnet-4-6`)
- Token estimate: ~3,000–8,000 input tokens, ~2,000 output tokens per resume
- Data read: `raw_resume_text`
- Next: Parse and store

**Step 6 — Structured Data Storage (API Route, continued)**
- System: `lib/anthropic/parsers/extraction-parser.ts` + Supabase
- What happens: Claude JSON response is validated and mapped to DB types; bulk insert into `experience_blocks`, `education`, `certifications`, `skills` in a single transaction; update `resume_profiles` with extracted `headline`, `summary`, computed `years_experience`
- Data written: All child tables, `resume_profiles.ingestion_status: 'completed'`
- Next: Client polling resolves

**Step 7 — Client Polling Resolution (Frontend)**
- System: `hooks/useIngestionStatus.ts`
- What happens: Hook polls `GET /api/profiles/:id` every 2 seconds with exponential backoff; on `ingestion_status: 'completed'`, invalidates React Query cache and redirects to `/profiles/{id}`
- Data read: `resume_profiles.ingestion_status`
- Next: User lands on profile detail page; can manually adjust extracted data

---

### Workflow B — Job Scraping → Scoring → Queue

**Trigger:** Either (a) user submits URLs via `ScrapeForm` manually, or (b) `GET /api/cron/scrape` fires on schedule.

**Step 1 — URL Submission**
- System: `POST /api/jobs/scrape`
- What happens: Incoming URLs are deduplicated against `job_listings.source_url`; new `job_listings` rows created with `scrape_status: 'pending'`; existing URLs are returned in `skipped` count
- Data written: `job_listings` rows
- Next: Firecrawl scrape

**Step 2 — Firecrawl Scraping**
- System: `lib/firecrawl/scraper.ts`
- What happens: Each URL is submitted to Firecrawl's `scrape` endpoint with `pageOptions: { onlyMainContent: true }`. Firecrawl returns structured markdown of job description. Requests are processed via `p-queue` with `concurrency: 3` to avoid hitting Firecrawl rate limits
- External API: Firecrawl API (`POST /v0/scrape`)
- Retry policy: 3 attempts with 2s/4s/8s backoff on 429 or 5xx
- Data written: `job_listings.description_raw: scraped markdown`, `scrape_status: 'scraped'`
- On failure: `scrape_status: 'failed'`
- Next: Claude job parsing

**Step 3 — Job Structure Parsing (Claude)**
- System: `lib/anthropic/prompts/job-scoring.ts` (parsing sub-prompt)
- What happens: Raw scraped markdown is sent to Claude to extract `title`, `company`, `location`, `requirements[]`, `nice_to_haves[]`, `technologies[]`, `salary_min`, `salary_max`, `employment_type`, `experience_level`
- External API: Anthropic Claude API
- Data written: `job_listings.description_structured`, `requirements`, `nice_to_haves`, `technologies`, all scalar fields
- Next: Scoring (if `auto_score: true`)

**Step 4 — Match Scoring (Claude)**
- System: `POST /api/jobs/:id/score` → `lib/anthropic/prompts/job-scoring.ts`
- What happens: The full profile (experience, skills, education) and job requirements are sent to Claude with a scoring prompt requesting a 0–100 match score and a detailed rationale explaining gaps and strengths
- External API: Anthropic Claude API
- Token estimate: ~5,000–10,000 input tokens, ~500 output tokens
- Data written: `application_packages` row with `match_score`, `match_rationale`, `status: 'scored'`
- Next: Job appears in `/jobs` queue with score badge

**Step 5 — Queue Display**
- System: Frontend (`/dashboard/jobs`)
- What happens: `useJobs` hook fetches scored jobs sorted by `match_score DESC`; user sees ranked list and can filter by score threshold
- Data read: `application_packages JOIN job_listings`
- Next: User selects high-scoring job → triggers Workflow C

---

### Workflow C — Document Generation → Authenticity Scoring → Delivery

**Trigger:** User clicks "Generate Application Package" on a job detail page.

**Step 1 — Generation Request**
- System: `POST /api/applications/:id/generate`
- What happens: Validates package ownership; creates `generated_documents` rows for each requested document type; sets `application_packages.status: 'generating'`
- Data written: `generated_documents` rows, package status update
- Next: Parallel document generation

**Step 2 — Resume Generation (Claude)**
- System: `lib/anthropic/prompts/resume-generation.ts`
- What happens: System prompt instructs Claude to act as an expert resume writer. Input includes full structured profile + job requirements + `style_preferences`. Claude outputs a tailored resume in markdown format, reordering and emphasizing experience that matches the role. Prompt explicitly instructs to maintain the user's original voice and avoid generic AI phrasing.
- External API: Anthropic Claude API
- Token estimate: ~6,000–12,000 input, ~2,000 output
- Data written: `generated_documents.content_markdown`, `generation_status: 'pending_authenticity'`
- Next: Authenticity check

**Step 3 — Cover Letter Generation (Claude, parallel)**
- System: `lib/anthropic/prompts/cover-letter.ts`
- What happens: Parallel to resume generation. Input includes profile, job, company context (scraped from job description), and style preferences. Output is a 3–4 paragraph cover letter.
- Token estimate: ~4,000 input, ~800 output
- Data written: Same as Step 2 but for `document_type: 'cover_letter'`
- Next: Authenticity check

**Step 4 — Questionnaire Generation (Claude, if applicable)**
- System: `lib/anthropic/prompts/questionnaire.ts`
- What happens: For each provided question, Claude generates a first-person response drawing from profile experience. Questions and answers are formatted as JSON array.
- Token estimate: ~3,000–5,000 input, ~1,000 output
- Data written: `generated_documents` with `document_type: 'questionnaire_response'`
- Next: Authenticity check

**Step 5 — Authenticity Scoring Loop (Claude)**
- System: `lib/anthropic/prompts/authenticity-check.ts`
- What happens: Each generated document is passed to Claude with a scoring prompt. Claude rates the document 0–10 on: sentence variety, vocabulary naturalness, paragraph structure, use of specificity vs. generic claims, tonal consistency. Score ≥ 7.0 is considered passing.
- External API: Anthropic Claude API
- Data written: `authenticity_scores` row inserted for each iteration; `generated_documents.final_authenticity_score`, `iteration_count` updated
- Iteration cap: Maximum 3 iterations per document. If score < 7.0 after 3 attempts, document is saved with `authenticity_passed: false` and flagged for human review
- Next: If passed → Step 6. If failed and iterations < 3 → re-generate with feedback injected into prompt, loop to Step 2/3/4

**Step 6 — Status Update**
- System: Supabase
- What happens: `application_packages.status` updated to `'generated'`; `generation_completed_at` set; Realtime event broadcast to `package:{package_id}` channel
- Data written: Package status
- Next: Frontend receives Realtime event, invalidates query cache, shows success toast

**Step 7 — (Optional) Save to Google Drive**
- System: `POST /api/documents/:id/drive`
- What happens: Triggered manually by user clicking "Save to Drive" or automatically if user has Drive connected and `auto_save_drive: true` preference. Document HTML is converted to Google Doc format via Drive API.
- External API: Google Drive API
- Data written: `generated_documents.drive_file_id`, `drive_file_url`

---

### Workflow D — Email Digest → One-Click Approve Flow

**Trigger:** `GET /api/cron/digest` fires daily at 08:00 UTC (configured in `vercel.json`).

**Step 1 — Eligible User Selection (Cron)**
- System: `GET /api/cron/digest`
- What happens: Queries `users` joined with `subscriptions` where `email_digest_enabled = true` AND no `email_digests` row with `created_at > now() - interval '24 hours'` for this user
- Data read: `users`, `subscriptions`, `email_digests`
- Next: For each eligible user, find pending packages

**Step 2 — Package Collection**
- System: Cron handler
- What happens: For each user, selects `application_packages` with `status: 'generated'` where no `digest_items` row exists yet for this package (prevents re-sending same package in multiple digests)
- Data read: `application_packages`, `digest_items`
- Skip user if 0 packages found
- Next: Create digest record

**Step 3 — Digest Record Creation**
- System: Supabase
- What happens: Creates `email_digests` row with `approve_token` (UUID), `token_expires_at = now() + 7 days`, `item_count`; creates `digest_items` rows for each package with `action: 'pending'`
- Data written: `email_digests`, `digest_items`
- Next: Build email

**Step 4 — Email Rendering**
- System: `lib/resend/templates/digest-email.tsx`
- What happens: React Email template renders digest items as a list of cards. Each card contains: job title, company, match score, thumbnail of resume preview. Two CTA buttons per item: "Approve" and "Skip". Each button links to `https://app.jobflowai.com/digest-approve/{approve_token}?action={approve|skip}&item_id={id}`. A single "Approve All" button links with no `item_id`.
- Data read: Package + job details joined
- Next: Send email

**Step 5 — Email Delivery (Resend)**
- System: `lib/resend/client.ts`
- What happens: Resend API called with `from: digest@jobflowai.com`, `to: user.email`, rendered HTML. Resend message ID stored.
- External API: Resend API (`POST /emails`)
- Data written: `email_digests.resend_message_id`, `status: 'sent'`, `sent_at`
- On failure: `status: 'failed'`, retry queued for next cron run

**Step 6 — User Clicks Approve Link (One-Click)**
- System: Browser → `/digest-approve/[token]` page (public, no auth)
- What happens: Page server component validates token against `email_digests.approve_token` and `token_expires_at`. If valid, renders `DigestApproveFlow` component with action pre-populated from query params.
- Data read: `email_digests`, `digest_items`
- Next: POST to approve API

**Step 7 — Approval Recording**
- System: `POST /api/digests/:id/approve`
- What happens: Token validated again (double validation). `digest_items.action` updated. For approved items: `application_packages.status` set to `'approved'`. No user session required — service role client used with token as the auth mechanism.
- Data written: `digest_items`, `application_packages`
- Response: Redirect to confirmation page or display inline success message

---

## 5. Third-Party Integration Points

### Supabase

**What it's used for:** PostgreSQL database, Auth (email/password + OAuth), Storage (resume files), Realtime (generation status updates)

**Auth/Credential Flow:**
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` — used in browser client and for public-facing anonymous operations
- `SUPABASE_SERVICE_ROLE_KEY` — server-side only, never exposed to client. Used for webhook handlers, cron routes, and operations requiring privilege elevation (writing to `subscriptions` table)
- Session management: `@supabase/ssr` manages JWT cookies via `proxy.ts` which calls `supabase.auth.getUser()` on every request and refreshes the access token if within 60 seconds of expiry

**SDK Methods Called:**
- `supabase.auth.signInWithPassword()`, `signUp()`, `signOut()`, `getUser()`
- `supabase.storage.from('resumes').upload()`, `.createSignedUrl()`
- `supabase.from('table').select()`, `.insert()`, `.update()`, `.delete()`, `.upsert()`
- `supabase.channel('package:{id}').on('postgres_changes', ...)` — Realtime for generation status

**Rate Limits:**
- Storage: 200MB per file upload (we enforce 10MB at application layer)
- Realtime: 200 concurrent connections per project (pro plan)
- DB: Connection pooling via Supabase's built-in PgBouncer in transaction mode

**Failure Modes:**
- DB unavailable: Return `503` with `Retry-After: 30`. Do not silently swallow — bubble to user.
- Storage unavailable: Fail ingestion with `storage_upload_failed` error code; allow re-upload
- Auth service down: Supabase handles this via their infrastructure SLA; no custom fallback needed

---

### Anthropic Claude API

**What it's used for:** Resume extraction, job parsing, match scoring, document generation, authenticity scoring

**Auth/Credential Flow:**
- `ANTHROPIC_API_KEY` in `.env.local`, server-side only. Never exposed to client.
- Single `Anthropic` client instance in `lib/anthropic/client.ts` instantiated at module level

**SDK Methods Called:**
- `anthropic.messages.create({ model: 'claude-sonnet-4-6', max_tokens, system, messages })`
- All calls use `response_format: { type: 'json_object' }` for structured outputs where applicable
- Prompt caching via `cache_control: { type: 'ephemeral' }` on static system prompt blocks for scoring and extraction prompts (reduces cost ~90% for repeated calls against same system prompt)

**Rate Limits:**
- Tier 1 (default): 50 requests/min, 40K tokens/min, 1M tokens/day
- Handling: `p-queue` with `concurrency: 5` and per-request timeout of 60s. On 429: exponential backoff starting at 10s, max 3 retries.
- Long-running generation route is given 300s Vercel timeout to accommodate multi-document generation with authenticity loops

**Failure Modes:**
- API unavailable: Mark `generated_documents.generation_status: 'failed'`, surface retry button to user
- Malformed JSON response: `extraction-parser.ts` uses `zod.safeParse()` on all responses; on parse failure, re-prompt once with explicit format correction; if still fails, fall back to partially extracted data and flag for manual review
- Context length exceeded: Truncate `raw_resume_text` to last 4,000 tokens and re-attempt (flag to user that truncation occurred)

---

### Firecrawl

**What it's used for:** Scraping job listing HTML into clean markdown text

**Auth/Credential Flow:**
- `FIRECRAWL_API_KEY` in `.env.local`, server-side only
- `FirecrawlApp` client initialized in `lib/firecrawl/client.ts`

**API Endpoints/Methods Called:**
- `firecrawl.scrapeUrl(url, { pageOptions: { onlyMainContent: true, includeHtml: false } })` — primary method
- No crawl (site-wide) mode is used; only single-URL scrape

**Rate Limits:**
- Hobby plan: 100 credits/month (each scrape = 1 credit). Pro: 3,000/month
- Application-layer quota: `job_listings` count per user per day enforced in `/api/jobs/scrape` before calling Firecrawl
- `p-queue` limits to `concurrency: 3` to avoid burst rate issues

**Failure Modes:**
- URL returns non-job content (e.g., redirect to login wall): Claude job-parsing step will return a low-confidence parse; system flags listing as `scrape_status: 'scraped'` but `description_structured: null`; user sees "content extraction failed" in UI
- 403/blocked by site: Set `scrape_status: 'failed'` with error `'site_blocked'`; suggest user copy-paste job description manually (future feature: manual paste input)
- 429 rate limit: Exponential backoff with p-queue; do not surface to user unless failure persists after 3 retries

---

### Resend

**What it's used for:** Transactional emails — digest delivery, welcome email, password reset (supplementary to Supabase Auth emails)

**Auth/Credential Flow:**
- `RESEND_API_KEY` in `.env.local`, server-side only
- `Resend` client singleton in `lib/resend/client.ts`
- From address: `digest@jobflowai.com`, `hello@jobflowai.com` (verified domain required)

**API Methods Called:**
- `resend.emails.send({ from, to, subject, react })` — sends React Email template rendered to HTML
- `resend.emails.get(messageId)` — used to check delivery status for digest audit

**Rate Limits:**
- Free plan: 100 emails/day, 3,000/month. Pro: 50,000/month
- Cron digest job caps at 50 sends per invocation to stay within daily limits safely

**Failure Modes:**
- Delivery failure: Resend returns bounce/complaint in webhook (register `POST /api/resend/webhook` if needed for bounce handling). For now: log to `email_digests.status: 'failed'`, retry next day
- Template render error: React Email components are tested in dev using `react-email dev`; errors caught and logged before send attempt; fallback to plain-text version

---

### Google Drive

**What it's used for:** Storing generated documents as Google Docs in the user's own Drive

**Auth/Credential Flow:**
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`
- OAuth2 flow: User clicks "Connect Google Drive" → `/api/google/auth` → Google consent → `/api/google/callback` → tokens stored encrypted in `google_tokens` table using Supabase `pgsodium`
- Scopes requested: `https://www.googleapis.com/auth/drive.file` (only files created by the app), `https://www.googleapis.com/auth/drive.metadata.readonly`
- Token refresh: `lib/google/auth.ts` checks `expiry_date` before each API call; if expired, calls `oauth2Client.refreshAccessToken()` and updates `google_tokens` row with new `access_token_encrypted` and `expiry_date`
- `googleapis` npm package used (`google-auth-library` + `@googleapis/drive`)

**API Methods Called:**
- `drive.files.create({ resource: { name, mimeType: 'application/vnd.google-apps.document', parents: [folderId] }, media: { mimeType: 'text/html', body: htmlContent } })` — create document
- `drive.files.create({ resource: { name, mimeType: 'application/vnd.google-apps.folder' } })` — create folder hierarchy
- `drive.files.list({ q: "name='JobFlow AI' and mimeType='application/vnd.google-apps.folder'" })` — check for existing root folder

**Rate Limits:**
- 1,000 requests per 100 seconds per user
- Drive saves are user-triggered (not bulk); well within limits

**Failure Modes:**
- Token refresh fails (user revoked access): Delete `google_tokens` row; update `users` to show Drive disconnected; notify user in UI with reconnect prompt
- Drive API quota exceeded: Return `429` to client; suggest retry in 1 minute; do not block application package status
- Network error during file creation: Return error to user; do not mark application package as failed — Drive save is non-blocking

---

### Stripe

**What it's used for:** Subscription billing — checkout, plan tier enforcement, billing portal, webhook-driven state sync

**Auth/Credential Flow:**
- `STRIPE_SECRET_KEY` (live/test) and `STRIPE_WEBHOOK_SECRET` in `.env.local`, server-side only
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` for client-side Stripe.js if needed for future payment form
- Webhook endpoint: `POST /api/stripe/webhooks` — must use `stripe.webhooks.constructEvent()` with raw body (requires `body: request.text()`, not `request.json()`)

**API Methods Called:**
- `stripe.customers.create()` / `stripe.customers.retrieve()`
- `stripe.checkout.sessions.create({ mode: 'subscription', ... })`
- `stripe.billingPortal.sessions.create()`
- `stripe.webhooks.constructEvent(payload, signature, secret)`

**Rate Limits:**
- 100 read requests/sec, 100 write requests/sec — not a concern at launch scale

**Failure Modes:**
- Webhook delivery failure: Stripe retries for 3 days with exponential backoff. Endpoint must return `200` quickly (within 30s); heavy processing (DB writes) done synchronously but kept minimal
- Checkout session creation fails: Return `502` to client; show "billing unavailable" error with support email
- Plan limit enforcement: Enforced at DB function level (`check_profile_limit()`) — cannot be bypassed even if webhook is delayed
- Webhook replay attacks: `stripe.webhooks.constructEvent()` validates signature and timestamp; reject events older than 300 seconds

---

### Paywall and Feature Gating

The `plan_tiers.features` JSONB column is the single source of truth for what each plan unlocks. The paywall is enforced at two layers:

**Server layer — `lib/auth/paywall.ts`:**
```typescript
// Usage in any API route:
const guard = await requireFeature(request, 'google_drive')
if (guard) return guard  // returns NextResponse with 403 + { error: 'upgrade_required', feature: 'google_drive' }
```
`requireFeature` reads the user's `subscriptions.plan_tier_id`, joins to `plan_tiers.features`, and checks the key. Returns `null` if allowed, a `NextResponse` if blocked. Callers early-return the guard response without additional logic.

**Client layer — `components/billing/PaywallGate.tsx`:**
```tsx
// Usage in any page or component:
<PaywallGate feature="google_drive">
  <ConnectDriveButton />
</PaywallGate>
// Renders UpgradePrompt (with plan name + CTA) if feature not on current plan
// Renders children if feature is unlocked
```
`PaywallGate` reads from `useSubscription()` hook which caches the plan features client-side. No extra API call per gate.

**Paywall feature matrix (initial):**

| Feature | Free | Pro | Unlimited |
|---|---|---|---|
| Resume profiles | 1 | 3 | Unlimited |
| Manual job scraping | ✓ | ✓ | ✓ |
| Automated cron scraping | — | ✓ | ✓ |
| Document generation (resume + cover letter) | ✓ | ✓ | ✓ |
| Questionnaire response generation | — | ✓ | ✓ |
| Authenticity iterations | 1 | 3 | 3 |
| Email digest | — | ✓ | ✓ |
| Google Drive save | — | ✓ | ✓ |

**Design intent for future additions:** Any new capability should default to a paid-only feature in `plan_tiers.features` seed data. The two-layer pattern (server `requireFeature` + client `PaywallGate`) means adding a paywall to a new feature is a 3-line change. Free tier access is opt-in at the seed level, not the default.

---

## 6. Data Flow Diagram (ASCII)

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║                          RESUME INGESTION PATH                                   ║
╚══════════════════════════════════════════════════════════════════════════════════╝

  User (Browser)                Next.js API              External Services
  ──────────────                ──────────               ────────────────────
  
  [Drop PDF/DOCX]
        │
        ▼
  /api/resumes/upload ─────────────────────────────► Supabase Storage
        │                                              (resumes/{uid}/{uuid})
        │ ◄─────────────────────────────────────────── { raw_resume_url }
        │
        ├── writes ──────────────────────────────────► Supabase DB
        │                                              resume_profiles
        │                                              (status: pending)
        ▼
  /api/profiles/:id/ingest
        │
        ├── reads ◄──────────────────────────────────── Supabase Storage
        │           (fetch file bytes)
        │
        ├── parse (pdf-parse / mammoth)
        │
        ├── sends ──────────────────────────────────── Anthropic Claude API
        │           system: resume-extraction prompt  ►  claude-sonnet-4-6
        │           user: raw_resume_text             ◄  { JSON profile }
        │
        ├── writes ──────────────────────────────────► Supabase DB
        │           experience_blocks                   (bulk insert)
        │           education                           ingestion_status
        │           certifications                      = 'completed'
        │           skills
        │
  [Client polls GET /api/profiles/:id]
        │
        ▼
  /profiles/{id} ──────── Display extracted profile ──────────────────────────────►



╔══════════════════════════════════════════════════════════════════════════════════╗
║                         JOB MATCHING PATH                                        ║
╚══════════════════════════════════════════════════════════════════════════════════╝

  Cron (Vercel) /                                        
  User (Browser)              Next.js API               External Services
  ─────────────               ──────────                ─────────────────

  [Submit URL /           
   cron trigger]
        │
        ▼
  /api/jobs/scrape
        │
        ├── dedup check ────────────────────────────► Supabase DB
        │                                              job_listings.source_url
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           job_listings (status: pending)
        │
        ├── sends ───────────────────────────────── Firecrawl API
        │           POST /v0/scrape                ►   (p-queue concurrency:3)
        │                                          ◄  { markdown content }
        │
        ├── sends ──────────────────────────────── Anthropic Claude API
        │           job parsing prompt             ►   claude-sonnet-4-6
        │                                          ◄  { structured job JSON }
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           job_listings (status: scraped)
        │           description_structured
        │
        ▼
  /api/jobs/:id/score
        │
        ├── reads ◄──────────────────────────────── Supabase DB
        │           resume_profiles + child tables
        │           job_listings
        │
        ├── sends ──────────────────────────────── Anthropic Claude API
        │           scoring prompt                 ►   claude-sonnet-4-6
        │           (profile + job requirements)   ◄  { score: 87, rationale }
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           application_packages
        │           (match_score, match_rationale)
        │
        ▼
  [/jobs page shows ranked queue]



╔══════════════════════════════════════════════════════════════════════════════════╗
║                      DOCUMENT GENERATION PATH                                    ║
╚══════════════════════════════════════════════════════════════════════════════════╝

  User (Browser)              Next.js API               External Services
  ──────────────              ──────────                ─────────────────

  [Click "Generate"]
        │
        ▼
  /api/applications/:id/generate
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           generated_documents (pending)
        │           application_packages (generating)
        │
        │    ┌─────────────────────────────────────────────────────────┐
        │    │   FOR EACH DOCUMENT TYPE (parallel):                    │
        │    │                                                         │
        │    │   ┌──────────────────────────────────────────────┐     │
        │    │   │  GENERATION LOOP (max 3 iterations)          │     │
        │    │   │                                              │     │
        │    │   │  ┌─── Claude generation prompt ────────────┐│     │
        │    │   │  │    (profile + job + feedback?)          ││     │
        │    │   │  │    Anthropic API                        ││     │
        │    │   │  └─────────────────────────────────────────┘│     │
        │    │   │          │ { content_markdown }              │     │
        │    │   │          ▼                                   │     │
        │    │   │  ┌─── Claude authenticity check ───────────┐│     │
        │    │   │  │    Anthropic API                        ││     │
        │    │   │  └─────────────────────────────────────────┘│     │
        │    │   │          │ { score, feedback }               │     │
        │    │   │          │                                   │     │
        │    │   │     score >= 7.0?                            │     │
        │    │   │     YES ──► exit loop                        │     │
        │    │   │     NO  ──► inject feedback, iterate         │     │
        │    │   │                                              │     │
        │    │   └──────────────────────────────────────────────┘     │
        │    └─────────────────────────────────────────────────────────┘
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           generated_documents (completed)
        │           authenticity_scores (each iteration)
        │           application_packages (generated)
        │                                          ► Supabase Realtime
        │                                            channel: package:{id}
        │
        ◄─── Realtime event received by client
        │
        ▼
  [/applications/{id} shows completed docs]
        │
        │  (optional)
        ▼
  /api/documents/:id/drive
        │
        ├── reads ◄──────────────────────────────── Supabase DB
        │           google_tokens (decrypt token)
        │
        ├── (refresh token if expired) ──────────► Google OAuth2 API
        │
        ├── creates ────────────────────────────── Google Drive API
        │           folder hierarchy
        │           Google Doc from HTML
        │
        └── writes ───────────────────────────────► Supabase DB
                    generated_documents.drive_file_url



╔══════════════════════════════════════════════════════════════════════════════════╗
║                         EMAIL DIGEST PATH                                        ║
╚══════════════════════════════════════════════════════════════════════════════════╝

  Vercel Cron                  Next.js API               External Services
  ───────────                  ──────────                ─────────────────

  [08:00 UTC daily]
        │
        ▼
  /api/cron/digest
        │
        ├── reads ◄──────────────────────────────── Supabase DB
        │           users (digest enabled, no digest today)
        │           application_packages (status: generated)
        │
        ├── writes ───────────────────────────────► Supabase DB
        │           email_digests (approve_token)
        │           digest_items (pending)
        │
        ├── renders React Email template (Resend)
        │
        ├── sends ──────────────────────────────── Resend API
        │           POST /emails                  ►  (user's email address)
        │                                         ◄  { id: messageId }
        │
        └── writes ───────────────────────────────► Supabase DB
                    email_digests (status: sent, resend_message_id)


  User (Email Client)          Public Next.js Page        Next.js API
  ───────────────────          ──────────────────          ──────────

  [Click "Approve" in email]
        │
        ▼
  /digest-approve/{token}?action=approve&item_id={id}
        │
        ├── validates token ─────────────────────► Supabase DB (service role)
        │                                           email_digests.approve_token
        │                                           token_expires_at
        ▼
  /api/digests/:id/approve
        │
        └── writes ───────────────────────────────► Supabase DB
                    digest_items.action = 'approved'
                    application_packages.status = 'approved'
```

---

## 7. Technical Risks and Mitigations

### Risk 1: Claude API Latency and Cost Overruns

**Description:** Document generation for a single application package involves 3 generation calls plus up to 9 authenticity check calls (3 docs × 3 iterations). At ~10,000 tokens per generation call and 30s average latency, a worst-case package generates in 6+ minutes and could cost $0.30–$0.90 per package at sonnet pricing. At scale, this is unsustainable.

**Likelihood:** High
**Impact:** High

**Mitigation:**
1. Implement prompt caching for static system prompt sections (resume-generation, cover-letter system prompts do not change per request) — reduces input token cost by ~80% for repeat calls
2. Set a hard per-user monthly `max_applications_per_month` limit enforced at the DB level per plan tier
3. Track `prompt_tokens` + `completion_tokens` per document; build a cost dashboard for monitoring
4. Reduce authenticity loop to 2 iterations max on free plan; 3 on pro
5. Cache job scoring results — if the same job is scored against the same profile a second time, return cached `application_packages` row instead of re-calling Claude

---

### Risk 2: Firecrawl Reliability and Anti-Scraping Measures

**Description:** Major job boards (LinkedIn, Indeed, Greenhouse, Lever, Workday) actively detect and block scrapers. Firecrawl may return empty content, CAPTCHAs, or login-wall HTML for a significant percentage of submitted URLs — especially from Vercel's shared IP ranges.

**Likelihood:** High
**Impact:** Medium

**Mitigation:**
1. Validate Firecrawl response: if `description_raw` is under 200 characters or contains "login" / "sign in" keywords, set `scrape_status: 'failed'` with error code `'content_too_short'` or `'login_wall_detected'`
2. Provide a manual paste fallback in the UI: users can paste job description text directly into a textarea on the job detail page, bypassing Firecrawl entirely
3. Use Firecrawl's `actions` field (if available on plan) to handle cookie consent dialogs
4. Do not silently save failed scrapes — surface them immediately so users can use fallback

---

### Risk 3: Google Drive OAuth Complexity and Token Expiry

**Description:** Google OAuth tokens expire every 1 hour. Refresh tokens can also be revoked by the user at any time or expire after 6 months of inactivity. A Drive save called hours after the user connected their account will fail silently if refresh is not handled correctly.

**Likelihood:** Medium
**Impact:** Medium

**Mitigation:**
1. `lib/google/auth.ts` always checks `expiry_date < Date.now() + 60_000` before every Drive API call and proactively refreshes
2. If `refreshAccessToken()` throws `invalid_grant`, delete the `google_tokens` row and set a `google_drive_disconnected: true` flag visible in settings UI
3. Drive save is explicitly non-blocking: application package status is never gated on Drive save success
4. Use `drive.file` scope (not full drive) to minimize OAuth consent friction and reduce user anxiety

---

### Risk 4: Authenticity Loop Infinite Retry / Runaway Cost

**Description:** If the authenticity threshold is set too high (e.g., 8.5+) or the generation prompt produces structurally AI-sounding content, the loop will hit the iteration cap on every document, waste tokens, and still produce content flagged as failing.

**Likelihood:** Medium
**Impact:** Medium

**Mitigation:**
1. Hard cap of 3 iterations regardless of score; never retry beyond cap automatically
2. Threshold set at 7.0 (not higher) to reflect realistic achievability with sonnet-4-6
3. Documents that fail after 3 iterations are still saved and surfaced to the user with a clear "Review Recommended" badge — they are not discarded
4. Log all authenticity scores for analysis; if >30% of documents fail after 3 iterations in production, lower the threshold or revise the generation prompts
5. The `force_retry` flag on `POST /api/documents/:id/authenticity` allows a manual additional attempt without counting toward the automatic loop cap

---

### Risk 5: Multi-Tenant RLS Policy Correctness

**Description:** A single misconfigured RLS policy could expose one user's resume data, generated documents, or application packages to another user. Given that the application handles sensitive career data, this is a critical security risk.

**Likelihood:** Low
**Impact:** High

**Mitigation:**
1. All tables with `user_id` column use identical RLS pattern: `auth.uid() = user_id` — no exceptions or conditional logic that could be bypassed
2. `SUPABASE_SERVICE_ROLE_KEY` is never used in client-side code; only in server-side routes with explicit comments noting why privilege elevation is needed
3. Write integration tests for RLS: use two test users and assert that User A cannot SELECT/UPDATE/DELETE User B's rows across all tables
4. `job_listings` table is intentionally shared (no user-level RLS for SELECT) — this is by design and documented explicitly; only the `application_packages` table scopes job interactions to users
5. Run `supabase inspect db lint` in CI to catch RLS warnings automatically

---

### Risk 6: Stripe Webhook Reliability and Plan Enforcement Race Conditions

**Description:** Stripe webhooks can arrive out of order, be delayed by minutes, or fail delivery. If a user pays for the Pro plan but the webhook hasn't processed yet, they will be blocked from creating profiles by the plan limit enforcement. Conversely, if a cancellation webhook is delayed, a canceled user retains Pro features.

**Likelihood:** Medium
**Impact:** Medium

**Mitigation:**
1. Idempotency: webhook handler uses `stripe_subscription_id` as the unique key for upsert — re-processing the same event is safe
2. For checkout: after redirect from Stripe Checkout success URL, poll `GET /api/profiles` for up to 10 seconds watching for `plan_limit` to increase — provides optimistic UX while webhook catches up
3. Plan limit is enforced at the DB function level (not just application logic), so it cannot be bypassed, but use the latest `subscriptions.status` which is authoritative
4. Webhook endpoint returns `200` immediately and processes synchronously but fast — DB writes for subscription updates are simple upserts, well within 30s Vercel timeout
5. Log all unhandled Stripe event types to prevent silent drops of new webhook event types introduced by Stripe API updates

---

### Risk 7: Vercel Edge/Node Cold Starts on Heavy Routes

**Description:** `/api/applications/:id/generate` is a long-running Node route (up to 300s) that makes multiple sequential Claude API calls. Vercel serverless functions have cold start latency of 200–800ms, and the 300s timeout is a hard wall — if generation takes longer, the function is killed mid-way and the document is left in a `generating` state permanently.

**Likelihood:** Medium
**Impact:** Medium

**Mitigation:**
1. Set `maxDuration: 300` in `vercel.json` for the generate route explicitly
2. Persist intermediate state: after each document is generated (before authenticity check), write `content_markdown` to DB. If function is killed, the partial document is recoverable
3. Add a background recovery cron (run hourly): find `generated_documents` with `generation_status: 'generating'` and `updated_at < now() - interval '10 minutes'` — reset to `'failed'` and notify user
4. For the authenticity loop, each iteration updates the DB immediately — partial progress is never lost
5. Future consideration: migrate generation to a dedicated background job service (Trigger.dev or Inngest) if cold start or timeout issues become frequent

---

### Risk 8: Resume Parsing Quality Variance

**Description:** PDF parsing quality varies dramatically depending on how the PDF was produced. PDFs generated from design tools (Canva, Adobe Illustrator) with embedded fonts, multi-column layouts, or text as vectors will produce garbled or empty raw text. DOCX files with complex tables or text boxes also produce poor extraction results.

**Likelihood:** High
**Impact:** Medium

**Mitigation:**
1. After text extraction, measure character count: if `raw_resume_text.length < 300`, flag as `parse_quality: 'low'` and surface a warning in the UI suggesting the user paste their resume text manually
2. Provide an explicit "manual text entry" path: a textarea on the profile creation page where users can paste their resume text directly, bypassing file parsing entirely
3. In the Claude extraction prompt, include instructions to handle partially structured input: "If sections are unclear or merged, infer best possible structure. Do not hallucinate information not present in the text."
4. Store `raw_resume_text` in the DB permanently so users can inspect what was extracted and report issues; this also allows re-running extraction without re-uploading

---

## 8. Recommended Build Sequence

### Phase 0 — Foundation (Week 1)
**Goal:** Deployable skeleton with auth, database, and CI/CD working end-to-end.

**Depends On:** Nothing. This is the starting point.

**Files/Features Built:**
- `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `.eslintrc.json`
- `supabase/config.toml`, `supabase/migrations/00001–00002` (plan_tiers, users)
- `lib/supabase/client.ts`, `server.ts`, `admin.ts`
- `proxy.ts` — session refresh and auth guard
- `app/(auth)/` — login, signup, confirm, reset-password pages
- `app/(dashboard)/layout.tsx` — dashboard shell (empty content area)
- `components/layout/Sidebar.tsx`, `Topbar.tsx`, `Providers.tsx`
- Vercel project setup with environment variables
- GitHub Actions CI: `npm run build`, `supabase db lint`

**Verification:** User can sign up, receive confirmation email, log in, see empty dashboard, log out. Supabase migrations apply cleanly. Vercel deployment succeeds.

---

### Phase 1 — Resume Profiles (Week 2)
**Goal:** Users can upload a resume, have it extracted by Claude, and view/edit their structured profile.

**Depends On:** Phase 0 complete. `ANTHROPIC_API_KEY` configured.

**Files/Features Built:**
- `supabase/migrations/00003–00008` (resume_profiles through skills)
- `lib/documents/pdf-parser.ts`, `docx-parser.ts`
- `lib/anthropic/client.ts`, `prompts/resume-extraction.ts`, `parsers/extraction-parser.ts`
- `app/api/resumes/upload/route.ts`
- `app/api/profiles/route.ts`, `[profileId]/route.ts`, `[profileId]/ingest/route.ts`
- `app/(dashboard)/profiles/` — list, new, `[profileId]` pages
- `components/profiles/` — ResumeUploader, IngestionProgress, ProfileForm, all editors
- `hooks/useProfiles.ts`, `useProfile.ts`, `useIngestionStatus.ts`
- `stores/profile-store.ts`
- `types/profiles.ts`, `types/database.ts` (generated)
- Plan limit enforcement function in migration `00017`

**Verification:** Upload a real PDF resume. Verify Claude extracts accurate experience, skills, education. Edit extracted data. Delete profile. Verify plan limit blocks 2nd profile on free tier.

---

### Phase 2 — Job Scraping and Scoring (Week 3)
**Goal:** Users can scrape job listings and see match scores against their profile.

**Depends On:** Phase 1 complete. `FIRECRAWL_API_KEY` configured.

**Files/Features Built:**
- `supabase/migrations/00009–00010` (job_listings, application_packages)
- `lib/firecrawl/client.ts`, `scraper.ts`, `parser.ts`
- `lib/anthropic/prompts/job-scoring.ts`, `parsers/scoring-parser.ts`
- `lib/queue/job-scrape-queue.ts`
- `app/api/jobs/route.ts`, `scrape/route.ts`, `[jobId]/route.ts`, `[jobId]/score/route.ts`
- `app/(dashboard)/jobs/` — list and detail pages
- `components/jobs/` — JobCard, JobList, JobScoreBadge, JobDetail, ScrapeForm, JobFilters
- `hooks/useJobs.ts`
- `vercel.json` — cron job definition for `/api/cron/scrape`
- `app/api/cron/scrape/route.ts`

**Verification:** Submit 3 job URLs via ScrapeForm. Verify scraping completes and stores raw content. Verify Claude scores each job against the test profile with a sensible score and rationale. Verify duplicate URL is skipped correctly. Verify cron route is protected by `CRON_SECRET`.

---

### Phase 3 — Document Generation and Authenticity (Week 4)
**Goal:** Users can generate tailored resumes and cover letters with authenticity scoring.

**Depends On:** Phase 2 complete. Application packages exist.

**Files/Features Built:**
- `supabase/migrations/00011–00012` (generated_documents, authenticity_scores)
- `lib/anthropic/prompts/resume-generation.ts`, `cover-letter.ts`, `questionnaire.ts`, `authenticity-check.ts`
- `lib/anthropic/parsers/document-parser.ts`
- `lib/documents/document-assembler.ts`
- `lib/queue/generation-queue.ts`
- `app/api/applications/route.ts`, `[packageId]/route.ts`, `[packageId]/generate/route.ts`
- `app/api/documents/[documentId]/route.ts`, `authenticity/route.ts`
- `app/(dashboard)/applications/` — board and detail pages
- `components/applications/` — all components
- `hooks/useApplications.ts`, `useGenerationStatus.ts`
- Supabase Realtime subscription in `useGenerationStatus.ts`
- `vercel.json` — `maxDuration: 300` for generate route

**Verification:** Generate a full application package for a scored job. Verify resume, cover letter are generated. Verify authenticity loop runs (inspect `authenticity_scores` rows). Verify `application_packages.status` transitions correctly. Verify Realtime event received in browser.

---

### Phase 4 — Email Digests and Approval Flow (Week 5)
**Goal:** Users receive daily email summaries and can approve application packages via email links.

**Depends On:** Phase 3 complete. `RESEND_API_KEY` configured. Resend domain verified.

**Files/Features Built:**
- `supabase/migrations/00013–00014` (email_digests, digest_items)
- `lib/resend/client.ts`, `templates/digest-email.tsx`, `templates/welcome-email.tsx`
- `app/api/digests/route.ts`, `send/route.ts`, `[digestId]/route.ts`, `[digestId]/approve/route.ts`
- `app/api/cron/digest/route.ts`
- `app/(dashboard)/digests/` — history and detail pages
- `app/digest-approve/[token]/page.tsx`
- `components/digests/` — all components
- `hooks/useDigests.ts`
- `vercel.json` — cron schedule `0 8 * * *` for digest

**Verification:** Trigger digest manually via API. Receive email with correct job listings. Click approve link in email without being logged in. Verify `application_packages.status` updated to `'approved'`. Verify expired token (>7 days) is rejected with a friendly error message.

---

### Phase 5 — Billing and Plan Enforcement (Week 6)
**Goal:** Stripe subscriptions are live, plan limits are enforced across the app, and upgrade prompts are shown.

**Depends On:** Phase 1 complete (profile limits exist). Stripe account with products/prices created.

**Files/Features Built:**
- `supabase/migrations/00015` (subscriptions)
- `lib/stripe/client.ts`, `plans.ts`, `webhooks.ts`
- `lib/auth/paywall.ts` — `requireFeature()` server guard
- `app/api/stripe/checkout/route.ts`, `portal/route.ts`, `webhooks/route.ts`
- `app/(dashboard)/settings/billing/page.tsx`
- `components/billing/` — PlanCard, UpgradePrompt, UsageIndicator, PaywallGate
- `hooks/useSubscription.ts` — exposes `plan.features` for client-side gating
- `supabase/seed.sql` — populate `plan_tiers` with Stripe price IDs and full `features` JSONB
- Apply `requireFeature()` guard to: `/api/jobs/scrape` (cron path), `/api/documents/:id/drive`, `/api/digests/send`, `/api/applications/:id/generate` (questionnaire type)
- Wrap gated UI sections with `<PaywallGate feature="...">` in: Drive save button, digest settings toggle, questionnaire generation option
- Test Stripe webhook via Stripe CLI local listener

**Verification:** Upgrade from free to pro plan via Stripe Checkout test mode. Verify profile limit increases from 1 to 3. Verify `subscriptions` row updated via webhook. Access billing portal to cancel. Verify `status: 'canceled'` reflected. Verify `<PaywallGate>` renders `UpgradePrompt` for a free user on a Pro-only feature. Verify `requireFeature()` returns `403` when a free user calls a gated API route directly.

---

### Phase 6 — Google Drive Integration (Week 7)
**Goal:** Users can connect Google Drive and save generated documents as Google Docs.

**Depends On:** Phase 3 complete. Google Cloud project with OAuth credentials configured.

**Files/Features Built:**
- `supabase/migrations/00016` (google_tokens)
- `lib/google/auth.ts`, `drive.ts`, `token-store.ts`
- `app/api/google/auth/route.ts`, `callback/route.ts`
- `app/api/documents/[documentId]/drive/route.ts`
- `app/(dashboard)/settings/integrations/page.tsx`
- `components/shared/` — reusable shared components finalized
- `hooks/useGoogleDrive.ts`

**Verification:** Connect Google Drive via OAuth. Generate a document and save to Drive. Verify Google Doc appears in user's Drive under `JobFlow AI/{company}/{role}` folder. Disconnect Drive and verify tokens deleted. Verify graceful failure when Drive is not connected.

---

### Phase 7 — Onboarding, Polish, and Production Readiness (Week 8)
**Goal:** First-run experience is smooth, all error states are handled, and the app is ready for public launch.

**Depends On:** All previous phases complete.

**Files/Features Built:**
- `app/(dashboard)/onboarding/page.tsx` — wizard: upload → profile → first job
- `lib/resend/templates/welcome-email.tsx` — triggered on new user creation
- `components/shared/ErrorBoundary.tsx`, `EmptyState.tsx`, all skeleton loaders
- Complete `NEXT_PUBLIC_*` variable audit — ensure no secrets exposed
- `supabase/seed.sql` — full seed with career_tracks and plan_tiers
- Performance: React Query `staleTime` tuning, Suspense boundaries on heavy pages
- Security: Review all RLS policies, run `supabase inspect db lint`, audit service role usage
- Monitoring: Add Vercel Analytics, set up error alerting via Vercel Log Drains or Sentry

**Verification:** New user signup flow completes onboarding wizard in under 5 minutes. All pages have appropriate loading and empty states. No `console.error` in production build. RLS integration tests pass. Stripe webhooks verified end-to-end in test mode. Lighthouse score ≥ 85 on dashboard pages.

---

### Critical Files for Implementation

- `/Users/marcusgray/jobflowAI/jobflowAI/supabase/migrations/00017_rls_policies.sql` — RLS policies are the most security-critical artifact in the entire schema; all other files depend on getting these right first
- `/Users/marcusgray/jobflowAI/jobflowAI/lib/anthropic/prompts/resume-extraction.ts` — the quality of Claude's structured extraction directly determines data quality across every downstream workflow
- `/Users/marcusgray/jobflowAI/jobflowAI/app/api/applications/[packageId]/generate/route.ts` — the most complex route in the system; orchestrates multi-document generation, the authenticity loop, Realtime events, and handles the longest execution window
- `/Users/marcusgray/jobflowAI/jobflowAI/proxy.ts` — session refresh and route protection apply to every request; a bug here either breaks auth for all users or exposes protected routes
- `/Users/marcusgray/jobflowAI/jobflowAI/lib/stripe/webhooks.ts` — plan tier state is entirely driven by Stripe events; errors here create billing/access inconsistencies that are difficult to diagnose after the fact