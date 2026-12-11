import { createFileRoute } from "@tanstack/react-router";
import { LoginScreen } from "@/components/ats/login";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Recruitment Workspace",
      "PRAKOM uPVC Windows & Doors private applicant tracking system.",
    ),
  component: LoginScreen,
});
