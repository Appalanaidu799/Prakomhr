ALTER TABLE public.jobs
  ADD COLUMN job_title text,
  ADD COLUMN job_description text,
  ADD COLUMN responsibilities text NOT NULL DEFAULT '',
  ADD COLUMN qualifications text NOT NULL DEFAULT '',
  ADD COLUMN required_skills text NOT NULL DEFAULT '',
  ADD COLUMN min_experience integer,
  ADD COLUMN max_experience integer,
  ADD COLUMN employment_type text NOT NULL DEFAULT 'full-time',
  ADD COLUMN openings integer NOT NULL DEFAULT 1,
  ADD COLUMN salary_range text,
  ADD COLUMN slug text,
  ADD COLUMN deleted_at timestamp with time zone;

UPDATE public.jobs SET job_title = title WHERE job_title IS NULL;
UPDATE public.jobs SET job_description = description WHERE job_description IS NULL;
UPDATE public.jobs SET slug = 'job-' || id::text WHERE slug IS NULL;

ALTER TABLE public.jobs
  ALTER COLUMN job_title SET NOT NULL,
  ALTER COLUMN job_description SET NOT NULL,
  ALTER COLUMN slug SET NOT NULL,
  ALTER COLUMN title SET DEFAULT '',
  ADD CONSTRAINT jobs_employment_type_check CHECK (employment_type IN ('full-time', 'part-time', 'contract')),
  ADD CONSTRAINT jobs_openings_check CHECK (openings > 0),
  ADD CONSTRAINT jobs_experience_check CHECK (
    (min_experience IS NULL OR min_experience >= 0)
    AND (max_experience IS NULL OR max_experience >= 0)
    AND (min_experience IS NULL OR max_experience IS NULL OR max_experience >= min_experience)
  ),
  ADD CONSTRAINT jobs_slug_unique UNIQUE (slug);

COMMENT ON COLUMN public.jobs.title IS 'DEPRECATED: replaced by job_title';
COMMENT ON COLUMN public.jobs.description IS 'DEPRECATED: replaced by job_description';

CREATE OR REPLACE FUNCTION public.validate_application_job_is_active()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.jobs
    WHERE id = NEW.job_id AND status = 'active' AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Applications are accepted only for active, non-archived jobs.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.validate_application_job_is_active() FROM public, anon;

CREATE TRIGGER applications_require_active_job
BEFORE INSERT OR UPDATE OF job_id ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.validate_application_job_is_active();

REVOKE SELECT ON public.jobs FROM anon;
GRANT SELECT (
  id, job_title, department, job_description, responsibilities, qualifications,
  required_skills, min_experience, max_experience, location, employment_type,
  openings, salary_range, status, slug, created_at, updated_at
) ON public.jobs TO anon;

CREATE POLICY public_active_jobs ON public.jobs
FOR SELECT TO anon
USING (status = 'active' AND deleted_at IS NULL);

INSERT INTO public.jobs (
  title, job_title, department, description, job_description, responsibilities,
  qualifications, required_skills, min_experience, max_experience, location,
  employment_type, openings, salary_range, status, slug
) VALUES (
  'HR Manager',
  'HR Manager',
  'Human Resources',
  'PRAKOM uPVC & Aluminium Windows and Doors is looking for an experienced and responsible HR Manager to manage the complete human resource operations of the company. The candidate will be responsible for recruitment, employee management, attendance, payroll coordination, employee engagement, HR policies and overall HR administration.',
  'PRAKOM uPVC & Aluminium Windows and Doors is looking for an experienced and responsible HR Manager to manage the complete human resource operations of the company. The candidate will be responsible for recruitment, employee management, attendance, payroll coordination, employee engagement, HR policies and overall HR administration.',
  $responsibilities$1. Manage the complete recruitment and selection process, including job postings, resume screening, interviews and onboarding.
2. Identify manpower requirements and coordinate with department heads.
3. Manage employee attendance, leave management and employee records.
4. Coordinate payroll processing, salary structures and employee benefits.
5. Develop and implement HR policies, procedures and company guidelines.
6. Handle employee grievances, disciplinary matters and workplace issues.
7. Manage employee performance reviews and appraisal processes.
8. Coordinate employee training and development programs.
9. Maintain HR documentation, employee files and statutory compliance records.
10. Prepare HR reports, recruitment reports and employee performance reports for management.
11. Improve employee engagement, retention and workplace culture.
12. Manage the complete employee lifecycle from joining to exit formalities.$responsibilities$,
  $qualifications$- MBA in Human Resources or Master''s degree in Human Resource Management.
- Bachelor''s degree in any relevant discipline.
- Additional HR certifications are an advantage.
- Previous experience in HR management, recruitment and general HR administration is preferred.
- Manufacturing or related industry experience is an advantage.$qualifications$,
  $skills$- Recruitment and Talent Acquisition
- Employee Relations
- Payroll and Attendance Management
- HR Policies and Administration
- Performance Management
- Labour Law and Statutory Compliance
- HRMS and MS Excel
- Communication and Leadership
- Problem Solving and Decision Making$skills$,
  5,
  8,
  'Kondapur',
  'full-time',
  1,
  'Negotiable, based on experience.',
  'active',
  'hr-manager'
)
ON CONFLICT (slug) DO NOTHING;