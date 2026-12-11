import type { ReactElement } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  UsersRound,
  ScanLine,
  UserRoundCheck,
  UserRoundX,
  Clock3,
  Inbox,
  ChartNoAxesCombined,
  CircleDot,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { recruitmentOverviewOptions } from "@/lib/ats/recruitment.functions";
import { EmptyState } from "./empty-state";

const metrics = [
  {
    label: "Total Jobs",
    icon: BriefcaseBusiness,
    detail: "All recruitment positions",
    tone: "navy",
  },
  { label: "Active Jobs", icon: CircleDot, detail: "Currently open positions", tone: "green" },
  { label: "Total Applications", icon: UsersRound, detail: "Applications received", tone: "blue" },
  { label: "Screened Candidates", icon: ScanLine, detail: "Screening completed", tone: "navy" },
  {
    label: "Shortlisted Candidates",
    icon: UserRoundCheck,
    detail: "Selected for the next step",
    tone: "green",
  },
  {
    label: "Not Shortlisted Candidates",
    icon: UserRoundX,
    detail: "Not selected to proceed",
    tone: "red",
  },
  { label: "Pending Screenings", icon: Clock3, detail: "Awaiting screening", tone: "amber" },
];

export function Dashboard(): ReactElement {
  const { data } = useSuspenseQuery(recruitmentOverviewOptions);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR RECRUITMENT WORKSPACE</div>
          <h1>Dashboard</h1>
          <p>A clear view of your hiring pipeline.</p>
        </div>
        <div className="workspace-status">
          <span className="status-dot" />
          Workspace connected
        </div>
      </div>
      <div className="metric-grid">
        {metrics.map((metric, index) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-card-top">
              <span>{metric.label}</span>
              <div className={`metric-icon tone-${metric.tone}`}>
                <metric.icon size={19} strokeWidth={1.7} />
              </div>
            </div>
            <strong>{data.counts[index] ?? 0}</strong>
            <p>{metric.detail}</p>
          </article>
        ))}
      </div>
      <div className="dashboard-columns">
        <section className="dashboard-panel recent-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Applications</h2>
              <p>The latest candidates in your pipeline</p>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/applications">
                View all
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="table-scroll">
            <table className="applications-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Applied for</th>
                  <th>ATS score</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((application) => (
                  <tr key={application.id}>
                    <td>
                      {application.candidate_name}
                      <span>{application.email}</span>
                    </td>
                    <td>{application.jobs?.job_title ?? "—"}</td>
                    <td>{application.ats_score ?? "—"}</td>
                    <td>{application.selection_status.replaceAll("_", " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.recent.length === 0 && (
            <EmptyState
              title="No applications yet"
              description="Your recent applications will appear here."
              icon={Inbox}
            />
          )}
        </section>
        <section className="dashboard-panel overview-panel">
          <div className="panel-heading">
            <div>
              <h2>Recruitment Overview</h2>
              <p>Your pipeline at a glance</p>
            </div>
            <Activity size={18} className="text-muted-foreground" />
          </div>
          <div className="pipeline-total">
            <strong>{data.counts[2] ?? 0}</strong>
            <span>Total candidates</span>
          </div>
          <div className="pipeline-list">
            {[
              { name: "Awaiting screening", count: data.counts[6], tone: "amber" },
              { name: "Screened", count: data.counts[3], tone: "blue" },
              { name: "Shortlisted", count: data.counts[4], tone: "green" },
              { name: "Not shortlisted", count: data.counts[5], tone: "red" },
            ].map((stage) => (
              <div key={stage.name}>
                <span>
                  <i className={`pipeline-dot tone-${stage.tone}`} />
                  {stage.name}
                </span>
                <strong>{stage.count ?? 0}</strong>
              </div>
            ))}
          </div>
          <div className="panel-note">
            <ShieldCheck size={14} />
            Only real recruitment data
          </div>
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Job-wise Application Statistics</h2>
              <p>Application activity across your open positions</p>
            </div>
            <BriefcaseBusiness size={18} className="text-muted-foreground" />
          </div>
          <EmptyState
            title="No job statistics yet"
            description="Statistics will appear as applications are received."
            icon={BriefcaseBusiness}
          />
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>ATS Score Distribution</h2>
              <p>A snapshot of candidate screening scores</p>
            </div>
            <ChartNoAxesCombined size={18} className="text-muted-foreground" />
          </div>
          <EmptyState
            title="No screening scores yet"
            description="Score distribution will appear after candidate screening."
            icon={ChartNoAxesCombined}
          />
        </section>
      </div>
    </>
  );
}
