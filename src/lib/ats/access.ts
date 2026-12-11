export const ADMIN_EMAIL = "naidu@prakom.in";

export function isAdminEmail(email?: string | null): boolean {
  return email?.toLowerCase() === ADMIN_EMAIL;
}
