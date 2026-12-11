import { createFileRoute } from "@tanstack/react-router";
import { NotShortlistedPage } from "@/components/ats/module-page";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/not-shortlisted")({
  head: () =>
    pageHead(
      "Not Shortlisted Candidates",
      "PRAKOM’s private not shortlisted candidates workspace.",
    ),
  component: NotShortlistedPage,
});
