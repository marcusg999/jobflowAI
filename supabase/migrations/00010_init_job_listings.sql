-- Job listings: one row per unique job URL (shared across users)
CREATE TABLE job_listings (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url            text NOT NULL,
  title                 text NOT NULL,
  company               text NOT NULL,
  location              text,
  is_remote             boolean NOT NULL DEFAULT false,
  salary_min            integer,
  salary_max            integer,
  salary_currency       text DEFAULT 'USD',
  description_raw       text,
  description_structured jsonb,
  requirements          text[] NOT NULL DEFAULT '{}',
  nice_to_haves         text[] NOT NULL DEFAULT '{}',
  technologies          text[] NOT NULL DEFAULT '{}',
  employment_type       text CHECK (employment_type IN ('full-time','part-time','contract','internship')),
  experience_level      text CHECK (experience_level IN ('entry','mid','senior','lead','executive')),
  scrape_status         text NOT NULL DEFAULT 'pending' CHECK (scrape_status IN ('pending','scraped','failed')),
  scrape_error          text,
  scraped_at            timestamptz,
  scraped_by_user_id    uuid REFERENCES users(id) ON DELETE SET NULL,
  posted_at             timestamptz,
  expires_at            timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

-- Unique URL index for deduplication
CREATE UNIQUE INDEX job_listings_source_url_idx ON job_listings (source_url);
CREATE INDEX job_listings_scraped_by_user_id_idx ON job_listings (scraped_by_user_id);
CREATE INDEX job_listings_technologies_idx ON job_listings USING GIN (technologies);
CREATE INDEX job_listings_created_at_idx ON job_listings (created_at DESC);

-- Auto-update updated_at
CREATE TRIGGER set_job_listings_updated_at
  BEFORE UPDATE ON job_listings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS
ALTER TABLE job_listings ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can read all listings (shared)
CREATE POLICY "job_listings_select" ON job_listings
  FOR SELECT TO authenticated USING (true);

-- Any authenticated user can insert
CREATE POLICY "job_listings_insert" ON job_listings
  FOR INSERT TO authenticated WITH CHECK (true);

-- Only the scraper or service role can update
CREATE POLICY "job_listings_update" ON job_listings
  FOR UPDATE TO authenticated
  USING (auth.uid() = scraped_by_user_id);
