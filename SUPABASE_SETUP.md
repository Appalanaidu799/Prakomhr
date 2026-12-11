# PRAKOM AI Recruitment Management System — Fresh Supabase Setup

This application uses a **fresh external Supabase project** (no Lovable backend or previous database migration).

## 1. Run the Fresh Database Schema, Storage & RLS Migration

Open your newly created Supabase project's **SQL Editor** and run the contents of:

- `supabase/migrations/202612100001_prakom_ats_fresh_schema.sql`

This creates:
- **6 tables**: `profiles`, `jobs`, `applications`, `shortlisted_candidates`, `hiring_campaigns`, `campaign_platform_posts`
- **2 private storage buckets**: `resumes` and `job-descriptions` (`public = false`)
- **Single-Admin Auth trigger & helper**: `public.handle_auth_user_sync()` and `public.is_authorized_admin()` restricted to `naidu@prakom.in`
- **Row Level Security (RLS)** on all 6 tables and `storage.objects`

## 2. Configure Supabase Authentication

In your Supabase Dashboard under **Authentication → Sign In / Providers**:
1. Disable **Allow new users to sign up** (`enable_signup = false`).
2. Disable **Anonymous Sign-Ins**.
3. Under **Authentication → Users → Add user**, create the single Admin user:
   - Email: `naidu@prakom.in`
   - Password: set a strong password privately
   - Check **Auto Confirm User** so `email_confirmed_at` is set immediately.

## 3. Configure Environment Variables

Set the following environment variables (matching `.env.example`):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `GEMINI_API_KEY` (server-side only)

Once configured, open the application and click **Test Connection** on the sign-in page to verify live connectivity to all 6 tables, 2 private buckets, Auth, and RLS enforcement.
