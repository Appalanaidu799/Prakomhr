-- ============================================================================
-- PRAKOM AI Recruitment Management System - Fresh Supabase Schema
-- ============================================================================
-- Tables:
--   1. public.profiles
--   2. public.jobs
--   3. public.applications
--   4. public.shortlisted_candidates
--   5. public.hiring_campaigns
--   6. public.campaign_platform_posts
-- Private Storage Buckets:
--   1. resumes
--   2. job-descriptions
-- Auth & Security:
--   - Single Admin login (naidu@prakom.in)
--   - No public Admin registration; no candidate login
--   - RLS enforced on all sensitive tables and storage objects
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared updated_at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT 'PRAKOM Admin',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enforce singleton admin grant at database level
CREATE UNIQUE INDEX IF NOT EXISTS profiles_single_admin_idx
  ON public.profiles (role)
  WHERE role = 'admin';

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Prevent client-side privilege escalation on profiles
CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Profile role cannot be modified from client sessions.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Profile email cannot be modified from client sessions.';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Profile active status cannot be modified from client sessions.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileges ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileges
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileges();

-- Auth lifecycle trigger: syncs auth.users -> public.profiles and grants admin
-- ONLY to the verified single admin account (naidu@prakom.in).
CREATE OR REPLACE FUNCTION public.handle_auth_user_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email text;
  v_full_name text;
  v_is_admin boolean;
BEGIN
  v_email := lower(coalesce(NEW.email, ''));
  v_full_name := coalesce(
    nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    'PRAKOM Admin'
  );
  v_is_admin := (v_email = 'naidu@prakom.in' AND NEW.email_confirmed_at IS NOT NULL);

  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    NEW.id,
    v_email,
    v_full_name,
    CASE WHEN v_is_admin THEN 'admin' ELSE 'user' END,
    true
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE
          WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name
          ELSE public.profiles.full_name
        END,
        role = CASE
          WHEN v_is_admin THEN 'admin'
          ELSE 'user'
        END,
        updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_synced ON auth.users;
CREATE TRIGGER on_auth_user_synced
  AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_sync();

-- ----------------------------------------------------------------------------
-- Admin verification helper (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_authorized_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    INNER JOIN auth.users u ON u.id = p.id
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.is_active = true
      AND lower(p.email) = 'naidu@prakom.in'
      AND lower(coalesce(u.email, '')) = 'naidu@prakom.in'
      AND u.email_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.is_authorized_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_authorized_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_authorized_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_authorized_admin() TO service_role;

-- ----------------------------------------------------------------------------
-- 2. jobs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_title text NOT NULL,
  department text,
  job_description text NOT NULL,
  responsibilities text NOT NULL DEFAULT '',
  qualifications text NOT NULL DEFAULT '',
  required_skills text NOT NULL DEFAULT '',
  min_experience integer CHECK (min_experience IS NULL OR min_experience >= 0),
  max_experience integer CHECK (max_experience IS NULL OR max_experience >= 0),
  location text,
  employment_type text NOT NULL DEFAULT 'full-time'
    CHECK (employment_type IN ('full-time', 'part-time', 'contract', 'internship')),
  openings integer NOT NULL DEFAULT 1 CHECK (openings >= 1),
  salary_range text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'inactive', 'archived')),
  slug text NOT NULL UNIQUE,
  job_description_storage_path text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT jobs_experience_range_check CHECK (
    min_experience IS NULL OR max_experience IS NULL OR max_experience >= min_experience
  )
);

CREATE INDEX IF NOT EXISTS jobs_status_idx ON public.jobs (status);
CREATE INDEX IF NOT EXISTS jobs_slug_idx ON public.jobs (slug);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. applications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE RESTRICT,
  candidate_name text NOT NULL,
  email text NOT NULL,
  mobile text NOT NULL,
  qualification text NOT NULL,
  experience_years numeric(4,1) NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  location text NOT NULL,
  resume_storage_path text NOT NULL,
  resume_filename text NOT NULL,
  resume_mime_type text NOT NULL,
  resume_size_bytes bigint CHECK (resume_size_bytes IS NULL OR resume_size_bytes > 0),
  ats_score integer CHECK (ats_score IS NULL OR (ats_score >= 0 AND ats_score <= 100)),
  matched_skills text[] NOT NULL DEFAULT '{}',
  missing_skills text[] NOT NULL DEFAULT '{}',
  ai_explanation text,
  screening_status text NOT NULL DEFAULT 'pending'
    CHECK (screening_status IN ('pending', 'processing', 'screened', 'failed')),
  screening_error text,
  selection_status text NOT NULL DEFAULT 'pending'
    CHECK (selection_status IN ('pending', 'shortlisted', 'not_shortlisted')),
  screened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS applications_job_id_idx ON public.applications (job_id);
CREATE INDEX IF NOT EXISTS applications_screening_status_idx ON public.applications (screening_status);
CREATE INDEX IF NOT EXISTS applications_selection_status_idx ON public.applications (selection_status);
CREATE INDEX IF NOT EXISTS applications_created_at_idx ON public.applications (created_at DESC);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. shortlisted_candidates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shortlisted_candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  ats_score integer NOT NULL CHECK (ats_score > 60 AND ats_score <= 100),
  review_stage text NOT NULL DEFAULT 'shortlisted'
    CHECK (review_stage IN ('shortlisted', 'interview_scheduled', 'offered', 'hired', 'declined')),
  admin_notes text,
  shortlisted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shortlisted_candidates_job_id_idx ON public.shortlisted_candidates (job_id);

DROP TRIGGER IF EXISTS trg_shortlisted_candidates_updated_at ON public.shortlisted_candidates;
CREATE TRIGGER trg_shortlisted_candidates_updated_at
  BEFORE UPDATE ON public.shortlisted_candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. hiring_campaigns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hiring_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  campaign_name text NOT NULL,
  target_audience text,
  campaign_brief text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hiring_campaigns_job_id_idx ON public.hiring_campaigns (job_id);

DROP TRIGGER IF EXISTS trg_hiring_campaigns_updated_at ON public.hiring_campaigns;
CREATE TRIGGER trg_hiring_campaigns_updated_at
  BEFORE UPDATE ON public.hiring_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. campaign_platform_posts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_platform_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.hiring_campaigns(id) ON DELETE CASCADE,
  platform text NOT NULL
    CHECK (platform IN ('linkedin', 'naukri', 'indeed', 'instagram', 'whatsapp', 'other')),
  post_title text NOT NULL,
  post_content text NOT NULL,
  tracking_url text,
  post_status text NOT NULL DEFAULT 'draft'
    CHECK (post_status IN ('draft', 'scheduled', 'published', 'archived')),
  published_at timestamptz,
  clicks_count integer NOT NULL DEFAULT 0 CHECK (clicks_count >= 0),
  applications_count integer NOT NULL DEFAULT 0 CHECK (applications_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS campaign_platform_posts_campaign_id_idx
  ON public.campaign_platform_posts (campaign_id);

DROP TRIGGER IF EXISTS trg_campaign_platform_posts_updated_at ON public.campaign_platform_posts;
CREATE TRIGGER trg_campaign_platform_posts_updated_at
  BEFORE UPDATE ON public.campaign_platform_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Public active-job lookup RPC (prevents table enumeration by anon)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_active_job(p_slug text)
RETURNS TABLE (
  id uuid,
  job_title text,
  department text,
  job_description text,
  responsibilities text,
  qualifications text,
  required_skills text,
  min_experience integer,
  max_experience integer,
  location text,
  employment_type text,
  openings integer,
  salary_range text,
  status text,
  slug text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    j.id,
    j.job_title,
    j.department,
    j.job_description,
    j.responsibilities,
    j.qualifications,
    j.required_skills,
    j.min_experience,
    j.max_experience,
    j.location,
    j.employment_type,
    j.openings,
    j.salary_range,
    j.status,
    j.slug,
    j.created_at,
    j.updated_at
  FROM public.jobs j
  WHERE j.slug = p_slug
    AND j.status = 'active'
    AND j.archived_at IS NULL
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_active_job(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_active_job(text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_public_active_job(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_active_job(text) TO service_role;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) across all 6 tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.shortlisted_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlisted_candidates FORCE ROW LEVEL SECURITY;

ALTER TABLE public.hiring_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hiring_campaigns FORCE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_platform_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_platform_posts FORCE ROW LEVEL SECURITY;

-- Revoke direct anonymous access on all sensitive tables
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.jobs FROM anon;
REVOKE ALL ON public.applications FROM anon;
REVOKE ALL ON public.shortlisted_candidates FROM anon;
REVOKE ALL ON public.hiring_campaigns FROM anon;
REVOKE ALL ON public.campaign_platform_posts FROM anon;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.applications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shortlisted_candidates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hiring_campaigns TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_platform_posts TO authenticated;

-- profiles policies
DROP POLICY IF EXISTS profiles_admin_select ON public.profiles;
CREATE POLICY profiles_admin_select
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_authorized_admin());

DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
CREATE POLICY profiles_admin_update
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_authorized_admin() AND id = auth.uid())
  WITH CHECK (public.is_authorized_admin() AND id = auth.uid());

-- jobs policies (Admin manages all jobs; public views active jobs only via get_public_active_job RPC)
DROP POLICY IF EXISTS jobs_admin_all ON public.jobs;
CREATE POLICY jobs_admin_all
  ON public.jobs FOR ALL
  TO authenticated
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- applications policies (Admin only; public candidate submission is validated & inserted server-side)
DROP POLICY IF EXISTS applications_admin_all ON public.applications;
CREATE POLICY applications_admin_all
  ON public.applications FOR ALL
  TO authenticated
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- shortlisted_candidates policies
DROP POLICY IF EXISTS shortlisted_candidates_admin_all ON public.shortlisted_candidates;
CREATE POLICY shortlisted_candidates_admin_all
  ON public.shortlisted_candidates FOR ALL
  TO authenticated
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- hiring_campaigns policies
DROP POLICY IF EXISTS hiring_campaigns_admin_all ON public.hiring_campaigns;
CREATE POLICY hiring_campaigns_admin_all
  ON public.hiring_campaigns FOR ALL
  TO authenticated
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- campaign_platform_posts policies
DROP POLICY IF EXISTS campaign_platform_posts_admin_all ON public.campaign_platform_posts;
CREATE POLICY campaign_platform_posts_admin_all
  ON public.campaign_platform_posts FOR ALL
  TO authenticated
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- ----------------------------------------------------------------------------
-- Private Storage Buckets: resumes & job-descriptions
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'job-descriptions',
  'job-descriptions',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS policies (private buckets: only authenticated admin can access directly;
-- public candidate resume uploads happen server-side via validated service_role endpoint)
DROP POLICY IF EXISTS storage_resumes_admin_select ON storage.objects;
CREATE POLICY storage_resumes_admin_select
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'resumes' AND public.is_authorized_admin());

DROP POLICY IF EXISTS storage_resumes_admin_delete ON storage.objects;
CREATE POLICY storage_resumes_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'resumes' AND public.is_authorized_admin());

DROP POLICY IF EXISTS storage_jd_admin_all ON storage.objects;
CREATE POLICY storage_jd_admin_all
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'job-descriptions' AND public.is_authorized_admin())
  WITH CHECK (bucket_id = 'job-descriptions' AND public.is_authorized_admin());
