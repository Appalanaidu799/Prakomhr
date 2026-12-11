import { createFileRoute } from "@tanstack/react-router";
import { JobsPage } from "@/components/ats/jobs-page";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/jobs")({
  head: () => pageHead("Job Management", "PRAKOM’s private job management workspace."),
  component: JobsPage,
});
