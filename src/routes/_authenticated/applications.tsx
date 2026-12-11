import { createFileRoute } from "@tanstack/react-router";
import { ApplicationsPage } from "@/components/ats/module-page";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/applications")({
  head: () => pageHead("All Applications", "PRAKOM’s private all applications workspace."),
  component: ApplicationsPage,
});
