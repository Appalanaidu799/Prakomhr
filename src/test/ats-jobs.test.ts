import { describe, expect, it } from "vitest";
import {
  createJobSlug,
  emptyJobValues,
  filterJobs,
  jobApplicationPath,
  jobFormSchema,
  type Job,
} from "@/lib/ats/jobs";

const hrManager: Job = {
  id: "8faac966-f814-4997-8c9f-5c7472a024dd",
  job_title: "HR Manager",
  department: "Human Resources",
  job_description: "Manage the complete human resource operations of the company.",
  responsibilities: "Manage recruitment and employee relations.",
  qualifications: "MBA in Human Resources",
  required_skills: "Recruitment and communication",
  min_experience: 5,
  max_experience: 8,
  location: "Kondapur",
  employment_type: "full-time",
  openings: 1,
  salary_range: "Negotiable, based on experience.",
  status: "active",
  slug: "hr-manager",
  created_at: "2026-12-08T10:54:00.000Z",
  updated_at: "2026-12-08T10:54:00.000Z",
  applicationCount: 0,
};

describe("Job management rules", () => {
  it("requires maximum experience to be at least the five-year HR Manager minimum", () => {
    const result = jobFormSchema.safeParse({
      ...emptyJobValues,
      job_title: "HR Manager",
      department: "Human Resources",
      job_description: "Manage the complete human resource operations.",
      responsibilities: "Manage recruitment and employees.",
      qualifications: "MBA in Human Resources",
      required_skills: "Recruitment",
      min_experience: 5,
      max_experience: 4,
      location: "Kondapur",
      status: "active",
    });
    expect(result.success).toBe(false);
  });

  it("searches HR Manager by title and applies department and status filters", () => {
    expect(filterJobs([hrManager], "hr man", "Human Resources", "active")).toHaveLength(1);
    expect(filterJobs([hrManager], "manager", "Operations", "active")).toHaveLength(0);
    expect(filterJobs([hrManager], "manager", "Human Resources", "closed")).toHaveLength(0);
  });

  it("uses the permanent HR Manager slug in its public application link", () => {
    expect(jobApplicationPath(hrManager.slug)).toBe("/apply/hr-manager");
  });

  it("creates distinct slugs for two jobs with the same title", () => {
    const first = createJobSlug("HR Manager", "8faac966-f814-4997-8c9f-5c7472a024dd");
    const second = createJobSlug("HR Manager", "f0ddbc09-b6fd-4f36-9f42-e37a5669de75");
    expect(first).toBe("hr-manager-8faac966");
    expect(second).toBe("hr-manager-f0ddbc09");
    expect(first).not.toBe(second);
  });
});
