import type { ReactElement } from "react";
import {
  UsersRound,
  UserRoundCheck,
  UserRoundX,
  ChartNoAxesCombined,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "./empty-state";

export function ModulePage({
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  icon: Icon,
}: {
  readonly title: string;
  readonly subtitle: string;
  readonly emptyTitle: string;
  readonly emptyDescription: string;
  readonly icon: LucideIcon;
}): ReactElement {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">RECRUITMENT WORKSPACE</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <span className="phase-badge">FOUNDATION</span>
      </div>
      <section className="module-empty">
        <EmptyState title={emptyTitle} description={emptyDescription} icon={Icon} />
      </section>
    </>
  );
}
export function ApplicationsPage(): ReactElement {
  return (
    <ModulePage
      title="All Applications"
      subtitle="Your complete candidate pipeline."
      emptyTitle="No applications yet"
      emptyDescription="Applications will appear here when recruitment begins."
      icon={UsersRound}
    />
  );
}
export function ShortlistedPage(): ReactElement {
  return (
    <ModulePage
      title="Shortlisted Candidates"
      subtitle="Candidates selected for the next step."
      emptyTitle="No shortlisted candidates"
      emptyDescription="Candidates will appear here after shortlisting."
      icon={UserRoundCheck}
    />
  );
}
export function NotShortlistedPage(): ReactElement {
  return (
    <ModulePage
      title="Not Shortlisted Candidates"
      subtitle="Candidates not selected to proceed."
      emptyTitle="No candidates to display"
      emptyDescription="Candidates will appear here after screening decisions."
      icon={UserRoundX}
    />
  );
}
export function ReportsPage(): ReactElement {
  return (
    <ModulePage
      title="Reports"
      subtitle="Recruitment insights and reporting."
      emptyTitle="No reports yet"
      emptyDescription="Recruitment reports will be available in a later stage."
      icon={ChartNoAxesCombined}
    />
  );
}
