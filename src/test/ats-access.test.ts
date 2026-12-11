import { describe, expect, it } from "vitest";
import { isAdminEmail } from "@/lib/ats/access";

describe("PRAKOM single admin identity", () => {
  it("recognizes naidu@prakom.in as the configured admin email", () => {
    expect(isAdminEmail("naidu@prakom.in")).toBe(true);
    expect(isAdminEmail("NAIDU@PRAKOM.IN")).toBe(true);
    expect(isAdminEmail("other@prakom.in")).toBe(false);
  });
  it("does not authorize the previous HR contact identity", () => {
    expect(isAdminEmail("hr@prakom.in")).toBe(false);
  });
  it("rejects missing email identities", () => {
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail()).toBe(false);
    expect(isAdminEmail("")).toBe(false);
  });
});
