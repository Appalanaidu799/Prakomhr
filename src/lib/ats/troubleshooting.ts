import { z } from "zod";

const sensitiveInput =
  /(?:\b(?:password|passwd|pwd|secret|api[_ -]?key|access[_ -]?token|refresh[_ -]?token)\s*[:=]\s*\S+|\bBearer\s+\S+|\bsb_secret_\S+|\bsk-[a-zA-Z0-9_-]+|\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)/iu;

export const troubleshootingInput = z.object({
  issue: z
    .string()
    .trim()
    .min(20, "Describe the issue in at least 20 characters.")
    .max(3000, "Keep the issue under 3,000 characters.")
    .refine(
      (issue) => !sensitiveInput.test(issue),
      "Remove passwords, tokens, and private keys before sending.",
    ),
});

export function requireTroubleshootingAdmin(allowed: boolean | null, failed: boolean): void {
  if (failed || allowed !== true) {
    throw new Error("Only the authorized PRAKOM admin can request troubleshooting advice.");
  }
}

export function troubleshootingFailure(code: string): string {
  switch (code) {
    case "payment_required":
      return "AI credits are unavailable. The workspace owner needs to add credits before another request.";
    case "rate_limited":
      return "AI troubleshooting is busy. Wait a few minutes before requesting advice again.";
    case "permission_denied":
      return "The workspace's AI access settings block this request. Ask the workspace owner to review AI access.";
    case "authentication_error":
    case "configuration_error":
      return "AI troubleshooting is not connected correctly. The workspace owner needs to check its AI connection.";
    case "network_error":
    case "timeout":
    case "operation_failed":
    case "unknown":
      return "The AI request could not be confirmed and may already have run. No automatic retry was made.";
    default:
      return "AI advice could not be completed. Your issue has been kept; no automatic retry was made.";
  }
}

export interface TroubleshootingResult {
  advice: string;
  error: string;
  reference: string;
}
