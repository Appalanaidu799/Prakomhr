import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/ats/dashboard";
import { recruitmentOverviewOptions } from "@/lib/ats/recruitment.functions";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "PRAKOM’s private recruitment dashboard and hiring pipeline."),
  loader: ({ context }) => context.queryClient.ensureQueryData(recruitmentOverviewOptions),
  component: Dashboard,
});
