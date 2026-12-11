import { createFileRoute } from "@tanstack/react-router";
import { ShortlistedPage } from "@/components/ats/module-page";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/shortlisted")({
  head: () =>
    pageHead("Shortlisted Candidates", "PRAKOM’s private shortlisted candidates workspace."),
  component: ShortlistedPage,
});
