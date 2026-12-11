import { createFileRoute } from "@tanstack/react-router";
import { LoginScreen } from "@/components/ats/login";
import { pageHead } from "@/lib/ats/metadata";

export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead("Admin Sign In", "Secure admin access for PRAKOM uPVC Windows & Doors recruitment."),
  component: LoginScreen,
});
