# PRAKOM ATS — Part 1

## Secure initial account setup
1. Open Lovable **More → Users → Add user → Create new user**.
2. Enter **naidu@prakom.in** and a strong, unique password privately in that screen. Do not share passwords in chat. The company HR contact remains hr@prakom.in and does not confer admin access.
3. Create the account. A database trigger creates its basic profile and the singleton admin grant automatically.
4. Sign in at `/` or `/auth`, then verify Dashboard and Settings. Logout returns to `/auth` and clears protected caches.

Public signup is disabled. Only the confirmed account matching the authorized email and the protected singleton role grant can access recruitment records. Other accounts have no recruitment access. No password or privileged key is embedded in app code.

## Included
Seven real database-backed summary counts, recent applications, professional empty dashboard sections, protected module navigation, read-only company information, four recruitment tables plus protected singleton admin authorization, timestamps and relationships, private resume and job-description buckets. All recruitment tables start empty.

## Deferred
Job editing, candidate application pages, document uploads, application links, AI screening and reports. Document uploads have no write policies in Part 1.

## Verification prerequisite
The existing confirmed naidu@prakom.in account has the singleton admin grant. No sample or test accounts are created automatically.
