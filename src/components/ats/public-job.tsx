import type { ReactElement } from "react";
import { BriefcaseBusiness, MapPin, UsersRound, Clock3, CircleOff } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Brand } from "@/components/ats/brand";
import { formatEmploymentType, formatExperience } from "@/lib/ats/jobs";
import { publicJobOptions } from "@/lib/ats/job.functions";

export function PublicJobPage({ slug }: { slug: string }): ReactElement {
  const { data: job } = useSuspenseQuery(publicJobOptions(slug));
  return (
    <div className="public-job-page">
      <header className="public-job-header">
        <Brand />
        <span>Careers at PRAKOM</span>
      </header>
      <main className="public-job-main">
        {job === null ? (
          <section className="public-job-unavailable">
            <CircleOff size={32} strokeWidth={1.5} />
            <h1>This job is not accepting applications</h1>
            <p>The position may be a draft, closed, archived, or the link may be incorrect.</p>
          </section>
        ) : (
          <article className="public-job-card">
            <div className="eyebrow">PRAKOM CAREERS</div>
            <h1>{job.job_title}</h1>
            <p className="public-job-department">{job.department}</p>
            <div className="public-job-facts">
              <span><MapPin />{job.location ?? "Location not specified"}</span>
              <span><BriefcaseBusiness />{formatEmploymentType(job.employment_type)}</span>
              <span><Clock3 />{formatExperience(job.min_experience, job.max_experience)}</span>
              <span><UsersRound />{job.openings} {job.openings === 1 ? "opening" : "openings"}</span>
            </div>
            <JobText title="Job Description" text={job.job_description} />
            <JobText title="Key Responsibilities" text={job.responsibilities} />
            <JobText title="Required Qualifications" text={job.qualifications} />
            <JobText title="Required Skills" text={job.required_skills} />
            {job.salary_range !== null && <JobText title="Salary Range" text={job.salary_range} />}
            <div className="public-job-notice">
              <strong>Application submission is coming next.</strong>
              <p>The candidate application form will be added in a separate stage.</p>
            </div>
          </article>
        )}
      </main>
      <footer className="public-job-footer">PRAKOM uPVC Windows & Doors · FOR QUALITY HOMES</footer>
    </div>
  );
}

function JobText({ title, text }: { title: string; text: string }): ReactElement {
  return (
    <section className="public-job-section">
      <h2>{title}</h2>
      <p>{text}</p>
    </section>
  );
}
