import { z } from "zod";

export const jobStatuses = ["active", "inactive", "draft", "archived"] as const;
export const employmentTypes = ["full-time", "part-time", "contract", "internship"] as const;

export const jobFormSchema = z
  .object({
    job_title: z.string().trim().min(2, "Enter a job title.").max(120),
    department: z.string().trim().min(2, "Enter a department.").max(100),
    job_description: z.string().trim().min(20, "Enter a detailed job description.").max(10_000),
    responsibilities: z.string().trim().min(10, "Enter the key responsibilities.").max(15_000),
    qualifications: z.string().trim().min(5, "Enter the required qualifications.").max(10_000),
    required_skills: z.string().trim().min(2, "Enter the required skills.").max(10_000),
    min_experience: z.number().int().min(0).max(50),
    max_experience: z.number().int().min(0).max(50),
    location: z.string().trim().min(2, "Enter a job location.").max(160),
    employment_type: z.enum(employmentTypes),
    openings: z.number().int().min(1).max(1000),
    salary_range: z.string().trim().max(160),
    status: z.enum(jobStatuses),
  })
  .superRefine((value, context) => {
    if (value.max_experience < value.min_experience) {
      context.addIssue({
        code: "custom",
        path: ["max_experience"],
        message: "Maximum experience must be at least the minimum experience.",
      });
    }
  });

export type JobFormValues = z.infer<typeof jobFormSchema>;

export interface Job {
  id: string;
  job_title: string;
  department: string | null;
  job_description: string;
  responsibilities: string;
  qualifications: string;
  required_skills: string;
  min_experience: number | null;
  max_experience: number | null;
  location: string | null;
  employment_type: string;
  openings: number;
  salary_range: string | null;
  status: string;
  slug: string;
  created_at: string;
  updated_at: string;
  applicationCount: number;
}

export const emptyJobValues: JobFormValues = {
  job_title: "",
  department: "",
  job_description: "",
  responsibilities: "",
  qualifications: "",
  required_skills: "",
  min_experience: 0,
  max_experience: 0,
  location: "",
  employment_type: "full-time",
  openings: 1,
  salary_range: "",
  status: "draft",
};

export function jobToFormValues(job: Job): JobFormValues {
  return {
    job_title: job.job_title,
    department: job.department ?? "",
    job_description: job.job_description,
    responsibilities: job.responsibilities,
    qualifications: job.qualifications,
    required_skills: job.required_skills,
    min_experience: job.min_experience ?? 0,
    max_experience: job.max_experience ?? 0,
    location: job.location ?? "",
    employment_type: isEmploymentType(job.employment_type) ? job.employment_type : "full-time",
    openings: job.openings,
    salary_range: job.salary_range ?? "",
    status: isJobStatus(job.status) ? job.status : "draft",
  };
}

export function isJobStatus(value: string): value is (typeof jobStatuses)[number] {
  return jobStatuses.some((status) => status === value);
}

export function isEmploymentType(value: string): value is (typeof employmentTypes)[number] {
  return employmentTypes.some((type) => type === value);
}

export function formatEmploymentType(value: string): string {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

export function formatExperience(minimum: number | null, maximum: number | null): string {
  if (minimum === null && maximum === null) {
    return "Not specified";
  }
  if (minimum === null) {
    return `Up to ${maximum ?? 0} years`;
  }
  if (maximum === null || minimum === maximum) {
    return `${minimum}+ years`;
  }
  return `${minimum}–${maximum} years`;
}

export function jobApplicationPath(slug: string): string {
  return `/apply/${encodeURIComponent(slug)}`;
}

export function filterJobs(
  jobs: ReadonlyArray<Job>,
  search: string,
  department: string,
  status: string,
): Array<Job> {
  const query = search.trim().toLowerCase();
  return jobs.filter(
    (job) =>
      (query === "" || job.job_title.toLowerCase().includes(query)) &&
      (department === "all" || job.department === department) &&
      (status === "all" || job.status === status),
  );
}

export function createJobSlug(title: string, uniqueId: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "")
    .slice(0, 70);
  return `${base.length > 0 ? base : "job"}-${uniqueId.slice(0, 8)}`;
}
