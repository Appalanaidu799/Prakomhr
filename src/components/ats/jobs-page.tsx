import { useMemo, useState, type ReactElement } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  BriefcaseBusiness,
  Copy,
  ExternalLink,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/ats/empty-state";
import { JobForm } from "@/components/ats/job-form";
import {
  createJob,
  deleteJob,
  jobsOptions,
  updateJob,
} from "@/lib/ats/job.functions";
import {
  formatEmploymentType,
  formatExperience,
  filterJobs,
  jobApplicationPath,
  type Job,
  type JobFormValues,
} from "@/lib/ats/jobs";

type EditorState = { mode: "create" } | { mode: "edit"; job: Job } | null;

export function JobsPage(): ReactElement {
  const { data: jobs } = useSuspenseQuery(jobsOptions);
  const queryClient = useQueryClient();
  const createJobFn = useServerFn(createJob);
  const updateJobFn = useServerFn(updateJob);
  const deleteJobFn = useServerFn(deleteJob);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState<EditorState>(null);
  const [viewJob, setViewJob] = useState<Job | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Job | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const departments = useMemo(
    () =>
      Array.from(new Set(jobs.map((job) => job.department))).filter(
        (value): value is string => value !== null && value !== "",
      ),
    [jobs],
  );
  const filteredJobs = useMemo(
    () => filterJobs(jobs, search, department, status),
    [department, jobs, search, status],
  );

  const refreshJobs = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["jobs"] }),
      queryClient.invalidateQueries({ queryKey: ["recruitment-overview"] }),
    ]);
  };

  const saveJob = async (values: JobFormValues): Promise<void> => {
    if (editor?.mode === "edit") {
      await updateJobFn({ data: { id: editor.job.id, values } });
      await refreshJobs();
      setEditor(null);
      toast.success("Job updated successfully.");
      return;
    }
    await createJobFn({ data: values });
    await refreshJobs();
    setEditor(null);
    toast.success("Job created successfully.");
  };

  const confirmDelete = async (): Promise<void> => {
    if (pendingDelete === null) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      const result = await deleteJobFn({ data: { id: pendingDelete.id } });
      await refreshJobs();
      setPendingDelete(null);
      if (result.outcome === "archived") {
        toast.success("Job archived. Its application history has been preserved.");
      } else {
        toast.success("Job deleted successfully.");
      }
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "The job could not be deleted.");
    } finally {
      setIsDeleting(false);
    }
  };

  const copyLink = async (job: Job): Promise<void> => {
    const link = `${window.location.origin}${jobApplicationPath(job.slug)}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Application link copied.");
    } catch {
      toast.error("The link could not be copied. Use Open Link instead.");
    }
  };

  const shareLink = async (job: Job): Promise<void> => {
    const url = `${window.location.origin}${jobApplicationPath(job.slug)}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${job.job_title} at PRAKOM`, text: `View the ${job.job_title} position at PRAKOM.`, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await copyLink(job);
  };

  return (
    <>
      <div className="page-heading jobs-page-heading">
        <div>
          <div className="eyebrow">RECRUITMENT WORKSPACE</div>
          <h1>Job Management</h1>
          <p>Create, manage and share your recruitment positions.</p>
        </div>
        <Button onClick={() => setEditor({ mode: "create" })}>
          <Plus /> Add New Job
        </Button>
      </div>

      <section className="jobs-panel">
        <div className="job-filters">
          <label className="job-search">
            <Search size={17} />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by job title"
              aria-label="Search jobs by job title"
            />
            {search !== "" && (
              <button type="button" aria-label="Clear job search" onClick={() => setSearch("")}>
                <X size={15} />
              </button>
            )}
          </label>
          <select className="job-select job-filter-select" aria-label="Filter by department" value={department} onChange={(event) => setDepartment(event.target.value)}>
            <option value="all">All departments</option>
            {departments.map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
          <select className="job-select job-filter-select" aria-label="Filter by job status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <span className="job-results-count">{filteredJobs.length} {filteredJobs.length === 1 ? "job" : "jobs"}</span>
        </div>

        {filteredJobs.length === 0 ? (
          <EmptyState
            title={jobs.length === 0 ? "No jobs yet" : "No matching jobs"}
            description={jobs.length === 0 ? "Add your first recruitment position." : "Try a different search or filter."}
            icon={jobs.length === 0 ? BriefcaseBusiness : Search}
          />
        ) : (
          <div className="table-scroll jobs-table-scroll">
            <table className="jobs-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Department</th>
                  <th>Location</th>
                  <th>Experience Required</th>
                  <th>Employment Type</th>
                  <th>Openings</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => (
                  <tr key={job.id}>
                    <td className="job-title-cell">{job.job_title}</td>
                    <td>{job.department ?? "—"}</td>
                    <td>{job.location ?? "—"}</td>
                    <td>{formatExperience(job.min_experience, job.max_experience)}</td>
                    <td>{formatEmploymentType(job.employment_type)}</td>
                    <td>{job.openings}</td>
                    <td><span className={`job-status job-status-${job.status}`}>{job.status.charAt(0).toUpperCase() + job.status.slice(1)}</span></td>
                    <td>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(job.created_at))}</td>
                    <td>
                      <div className="job-actions">
                        <Button variant="ghost" size="icon" className="job-action" aria-label={`View ${job.job_title}`} title="View" onClick={() => setViewJob(job)}><Eye /></Button>
                        <Button variant="ghost" size="icon" className="job-action" aria-label={`Edit ${job.job_title}`} title="Edit" onClick={() => setEditor({ mode: "edit", job })}><Pencil /></Button>
                        <Button variant="ghost" size="icon" className="job-action job-action-delete" aria-label={`Delete ${job.job_title}`} title="Delete" onClick={() => { setPendingDelete(job); setDeleteError(""); }}><Trash2 /></Button>
                        {job.status === "active" && (
                          <>
                            <Button variant="ghost" size="icon" className="job-action" aria-label={`Copy application link for ${job.job_title}`} title="Copy Link" onClick={() => void copyLink(job)}><Copy /></Button>
                            <Button variant="ghost" size="icon" className="job-action" asChild>
                              <a href={jobApplicationPath(job.slug)} target="_blank" rel="noreferrer" aria-label={`Open application link for ${job.job_title}`} title="Open Link"><ExternalLink /></a>
                            </Button>
                            <Button variant="ghost" size="icon" className="job-action" aria-label={`Share application link for ${job.job_title}`} title="Share Link" onClick={() => void shareLink(job)}><Share2 /></Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open) { setEditor(null); } }}>
        <DialogContent className="job-editor-dialog">
          <DialogHeader>
            <DialogTitle>{editor?.mode === "edit" ? "Edit Job" : "Add New Job"}</DialogTitle>
            <DialogDescription>
              {editor?.mode === "edit" ? "Update any job detail and save your changes." : "Enter the complete details for the new position."}
            </DialogDescription>
          </DialogHeader>
          {editor !== null && (
            <JobForm
              job={editor.mode === "edit" ? editor.job : null}
              onSave={saveJob}
              onCancel={() => setEditor(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={viewJob !== null} onOpenChange={(open) => { if (!open) { setViewJob(null); } }}>
        <DialogContent className="job-editor-dialog job-view-dialog">
          {viewJob !== null && (
            <>
              <DialogHeader>
                <DialogTitle>{viewJob.job_title}</DialogTitle>
                <DialogDescription>{viewJob.department} · {viewJob.location}</DialogDescription>
              </DialogHeader>
              <div className="job-view-facts">
                <span><strong>Status</strong>{viewJob.status}</span>
                <span><strong>Employment</strong>{formatEmploymentType(viewJob.employment_type)}</span>
                <span><strong>Experience</strong>{formatExperience(viewJob.min_experience, viewJob.max_experience)}</span>
                <span><strong>Openings</strong>{viewJob.openings}</span>
              </div>
              <JobDetail title="Job Description" text={viewJob.job_description} />
              <JobDetail title="Key Responsibilities" text={viewJob.responsibilities} />
              <JobDetail title="Required Qualifications" text={viewJob.qualifications} />
              <JobDetail title="Required Skills" text={viewJob.required_skills} />
              {viewJob.salary_range !== null && <JobDetail title="Salary Range" text={viewJob.salary_range} />}
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open && !isDeleting) { setPendingDelete(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this job?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete !== null && pendingDelete.applicationCount > 0
                ? `${pendingDelete.job_title} has existing applications. It will be archived instead of permanently deleted, preserving every candidate record.`
                : `${pendingDelete?.job_title ?? "This job"} will be permanently deleted. This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError !== "" && <p className="form-error" role="alert">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={isDeleting} onClick={(event) => { event.preventDefault(); void confirmDelete(); }}>
              {isDeleting && <LoaderCircle className="animate-spin" />}
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function JobDetail({ title, text }: { title: string; text: string }): ReactElement {
  return (
    <section className="job-view-section">
      <h3>{title}</h3>
      <p>{text}</p>
    </section>
  );
}
