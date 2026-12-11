import { createFileRoute } from "@tanstack/react-router";
import { CompanySettings } from "@/components/ats/settings";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () =>
    pageHead(
      "Settings",
      "PRAKOM company information and admin sign-in and access troubleshooting.",
    ),
  component: CompanySettings,
});
