-- Application packages: one row per (profile, job) pairing
CREATE TABLE application_packages (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id              uuid NOT NULL REFERENCES resume_profiles(id) ON DELETE CASCADE,
  job_listing_id          uuid NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  match_score             numeric(5,2),
  match_rationale         text,
  status                  text NOT NULL DEFAULT 'scored'
                            CHECK (status IN ('scored','generating','generated','approved','applied','rejected','archived')),
  generation_started_at   timestamptz,
  generation_completed_at timestamptz,
  drive_folder_id         text,
  notes                   text,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, job_listing_id)
);

CREATE INDEX application_packages_user_id_idx ON application_packages (user_id);
CREATE INDEX application_packages_profile_id_idx ON application_packages (profile_id);
CREATE INDEX application_packages_job_listing_id_idx ON application_packages (job_listing_id);
CREATE INDEX application_packages_user_id_status_idx ON application_packages (user_id, status);

CREATE TRIGGER set_application_packages_updated_at
  BEFORE UPDATE ON application_packages
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE application_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "application_packages_all" ON application_packages
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
