# Fix sign-in for naidu@prakom.in

## What I found
- The account naidu@prakom.in exists, is confirmed and has admin access.
- It signed in successfully today at 07:21 UTC, so the app and admin permission work.
- The 07:34 attempt was rejected by sign-in with "invalid login credentials": the password saved for this account is not "Naidu@799" (it was likely changed or saved differently).

## Immediate step (you, no code)
Open More → Users, find naidu@prakom.in, set a new password there, then sign in with it.

## App change: add "Forgot password?"
1. Add a "Forgot password?" link under the password field on the sign-in screen.
2. It asks for the email and sends a reset link (only to the admin email; the message is the same for any email so it reveals nothing).
3. Add a public /reset-password page where you choose a new password, then go to the dashboard.
4. Make the error message clearer: "Incorrect email or password."

## Technical details
- `resetPasswordForEmail(email, { redirectTo: origin + '/reset-password' })`.
- `/reset-password` route (public, ssr false) detects the recovery session via `onAuthStateChange` PASSWORD_RECOVERY, calls `updateUser({ password })`, then runs the existing `is_authorized_admin` check.
- Signup remains disabled; no access rules change.
