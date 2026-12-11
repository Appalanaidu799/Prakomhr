import { describe, expect, it } from "vitest";
import {
  requireTroubleshootingAdmin,
  troubleshootingInput,
} from "@/lib/ats/troubleshooting";

describe("Admin access troubleshooting", () => {
  it("requires the protected admin permission, not just a signed-in account", () => {
    expect(() => {
      requireTroubleshootingAdmin(false, false);
    }).toThrow();
    expect(() => {
      requireTroubleshootingAdmin(null, false);
    }).toThrow();
    expect(() => {
      requireTroubleshootingAdmin(true, true);
    }).toThrow();
    expect(() => {
      requireTroubleshootingAdmin(true, false);
    }).not.toThrow();
  });
  it("accepts an issue and trims surrounding whitespace", () => {
    expect(
      troubleshootingInput.parse({ issue: "  Dashboard returns me to the sign-in page.  " }).issue,
    ).toBe("Dashboard returns me to the sign-in page.");
  });
  it("rejects blank and oversized input", () => {
    expect(troubleshootingInput.safeParse({ issue: " " }).success).toBe(false);
    expect(troubleshootingInput.safeParse({ issue: "a".repeat(3001) }).success).toBe(false);
  });
  it("blocks recognizable credentials before a model request", () => {
    expect(
      troubleshootingInput.safeParse({ issue: "I tried password=private-value and cannot sign in" })
        .success,
    ).toBe(false);
    expect(
      troubleshootingInput.safeParse({
        issue: "Error with Authorization: Bearer secret-token-value",
      }).success,
    ).toBe(false);
    expect(
      troubleshootingInput.safeParse({
        issue: "I used sb_secret_private-key-value for this request",
      }).success,
    ).toBe(false);
  });
  it("accepts the length boundaries but rejects descriptions below the minimum", () => {
    expect(troubleshootingInput.safeParse({ issue: "a".repeat(20) }).success).toBe(true);
    expect(troubleshootingInput.safeParse({ issue: "a".repeat(3000) }).success).toBe(true);
    expect(troubleshootingInput.safeParse({ issue: "a".repeat(19) }).success).toBe(false);
  });
});
