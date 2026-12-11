import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/ats/module-page";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => pageHead("Reports", "PRAKOM’s private reports workspace."),
  component: ReportsPage,
});
