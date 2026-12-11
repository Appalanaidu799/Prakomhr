import { useEffect, useState, type ReactElement } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  emptyJobValues,
  employmentTypes,
  formatEmploymentType,
  jobFormSchema,
  jobStatuses,
  jobToFormValues,
  type Job,
  type JobFormValues,
} from "@/lib/ats/jobs";

interface JobFormProps {
  job: Job | null;
  onSave: (values: JobFormValues) => Promise<void>;
  onCancel: () => void;
}

export function JobForm({ job, onSave, onCancel }: JobFormProps): ReactElement {
  const [saveError, setSaveError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: job === null ? emptyJobValues : jobToFormValues(job),
  });

  useEffect(() => {
    reset(job === null ? emptyJobValues : jobToFormValues(job));
    setSaveError("");
  }, [job, reset]);

  const submit = handleSubmit(async (values) => {
    setSaveError("");
    try {
      await onSave(values);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "The job could not be saved.");
    }
  });

  return (
    <form className="job-form" onSubmit={submit} noValidate>
      <div className="job-form-grid">
        <FormField label="Job Title" error={errors.job_title?.message}>
          <Input placeholder="e.g. Production Supervisor" {...register("job_title")} />
        </FormField>
        <FormField label="Department" error={errors.department?.message}>
          <Input placeholder="e.g. Operations" {...register("department")} />
        </FormField>
      </div>
      <FormField label="Job Description" error={errors.job_description?.message}>
        <Textarea rows={5} placeholder="Describe the role and its purpose" {...register("job_description")} />
      </FormField>
      <FormField label="Key Responsibilities" error={errors.responsibilities?.message}>
        <Textarea rows={6} placeholder="List the main responsibilities" {...register("responsibilities")} />
      </FormField>
      <FormField label="Required Qualifications" error={errors.qualifications?.message}>
        <Textarea rows={4} placeholder="List education and experience requirements" {...register("qualifications")} />
      </FormField>
      <FormField label="Required Skills" error={errors.required_skills?.message}>
        <Textarea rows={4} placeholder="List the skills needed for this role" {...register("required_skills")} />
      </FormField>
      <div className="job-form-grid job-form-four-columns">
        <FormField label="Minimum Experience (years)" error={errors.min_experience?.message}>
          <Input type="number" min="0" max="50" {...register("min_experience", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Maximum Experience (years)" error={errors.max_experience?.message}>
          <Input type="number" min="0" max="50" {...register("max_experience", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Number of Openings" error={errors.openings?.message}>
          <Input type="number" min="1" max="1000" {...register("openings", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Employment Type" error={errors.employment_type?.message}>
          <select className="job-select" {...register("employment_type")}>
            {employmentTypes.map((type) => (
              <option value={type} key={type}>{formatEmploymentType(type)}</option>
            ))}
          </select>
        </FormField>
      </div>
      <div className="job-form-grid">
        <FormField label="Job Location" error={errors.location?.message}>
          <Input placeholder="e.g. Kondapur" {...register("location")} />
        </FormField>
        <FormField label="Salary Range (Optional)" error={errors.salary_range?.message}>
          <Input placeholder="e.g. Negotiable, based on experience" {...register("salary_range")} />
        </FormField>
      </div>
      <FormField label="Job Status" error={errors.status?.message}>
        <select className="job-select" {...register("status")}>
          {jobStatuses.map((status) => (
            <option value={status} key={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </FormField>
      {saveError !== "" && <p className="form-error" role="alert">{saveError}</p>}
      <div className="job-form-actions">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="animate-spin" />}
          {job === null ? "Save Job" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactElement;
}): ReactElement {
  return (
    <label className="job-form-field">
      <span>{label}</span>
      {children}
      {error !== undefined && <small role="alert">{error}</small>}
    </label>
  );
}
