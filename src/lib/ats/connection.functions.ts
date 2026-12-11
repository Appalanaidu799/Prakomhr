import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ADMIN_EMAIL, isAdminEmail } from "./access";

export interface TableCheckResult {
  table: string;
  exists: boolean;
  rowCount: number | null;
  error: string | null;
}

export interface BucketCheckResult {
  bucket: string;
  exists: boolean;
  isPrivate: boolean;
  error: string | null;
}

export interface SupabaseConnectionReport {
  checkedAt: string;
  configured: boolean;
  connected: boolean;
  missingEnvVars: Array<string>;
  geminiConfigured: boolean;
  tables: Array<TableCheckResult>;
  buckets: Array<BucketCheckResult>;
  authStatus: {
    reachable: boolean;
    adminUserExists: boolean;
    adminEmailConfirmed: boolean;
    error: string | null;
  };
  rlsStatus: {
    anonApplicationsBlocked: boolean;
    anonAdminRpcBlocked: boolean;
    error: string | null;
  };
}

interface ServerEnvConfig {
  url: string;
  publishableKey: string;
  serviceRoleKey: string;
  missing: Array<string>;
  geminiConfigured: boolean;
}

const REQUIRED_TABLES = [
  "profiles",
  "jobs",
  "applications",
  "shortlisted_candidates",
  "hiring_campaigns",
  "campaign_platform_posts",
] as const;

const REQUIRED_BUCKETS = ["resumes", "job-descriptions"] as const;

function resolveServerEnv(): ServerEnvConfig {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const publishableKey =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["SUPABASE_ANON_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_ANON_KEY"] ??
    "";
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  const geminiKey = process.env["GEMINI_API_KEY"] ?? "";

  const missing: Array<string> = [];
  if (url.length === 0) {
    missing.push("SUPABASE_URL / VITE_SUPABASE_URL");
  }
  if (publishableKey.length === 0) {
    missing.push("SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_PUBLISHABLE_KEY");
  }
  if (serviceRoleKey.length === 0) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }

  return {
    url: url.replace(/\/+$/u, ""),
    publishableKey,
    serviceRoleKey,
    missing,
    geminiConfigured: geminiKey.length > 0,
  };
}

export const testSupabaseConnection = createServerFn({ method: "GET" }).handler(
  async (): Promise<SupabaseConnectionReport> => {
    const env = resolveServerEnv();
    const checkedAt = new Date().toISOString();

    if (env.missing.length > 0) {
      return {
        checkedAt,
        configured: false,
        connected: false,
        missingEnvVars: env.missing,
        geminiConfigured: env.geminiConfigured,
        tables: REQUIRED_TABLES.map((table) => ({
          table,
          exists: false,
          rowCount: null,
          error: "Supabase credentials not configured",
        })),
        buckets: REQUIRED_BUCKETS.map((bucket) => ({
          bucket,
          exists: false,
          isPrivate: false,
          error: "Supabase credentials not configured",
        })),
        authStatus: {
          reachable: false,
          adminUserExists: false,
          adminEmailConfirmed: false,
          error: "Supabase credentials not configured",
        },
        rlsStatus: {
          anonApplicationsBlocked: false,
          anonAdminRpcBlocked: false,
          error: "Supabase credentials not configured",
        },
      };
    }

    const tableChecks = await Promise.all(
      REQUIRED_TABLES.map(async (table): Promise<TableCheckResult> => {
        const { count, error } = await supabaseAdmin
          .from(table)
          .select("id", { count: "exact", head: true });
        if (error !== null) {
          return { table, exists: false, rowCount: null, error: error.message };
        }
        return { table, exists: true, rowCount: count ?? 0, error: null };
      }),
    );

    const { data: bucketList, error: bucketError } = await supabaseAdmin.storage.listBuckets();
    const bucketChecks: Array<BucketCheckResult> = REQUIRED_BUCKETS.map((bucket) => {
      if (bucketError !== null) {
        return { bucket, exists: false, isPrivate: false, error: bucketError.message };
      }
      const match = (bucketList ?? []).find((item) => item.id === bucket || item.name === bucket);
      if (match === undefined) {
        return { bucket, exists: false, isPrivate: false, error: "Bucket not found" };
      }
      const isPrivate = !match.public;
      return {
        bucket,
        exists: true,
        isPrivate,
        error: isPrivate ? null : "Bucket is public; must be private",
      };
    });

    const { data: userPage, error: authError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 50,
    });
    const adminUser =
      authError === null
        ? (userPage.users ?? []).find((user) => isAdminEmail(user.email))
        : undefined;
    const authStatus = {
      reachable: authError === null,
      adminUserExists: adminUser !== undefined,
      adminEmailConfirmed:
        adminUser !== undefined &&
        adminUser.email_confirmed_at !== undefined &&
        adminUser.email_confirmed_at !== null,
      error:
        authError === null
          ? adminUser === undefined
            ? `Admin user (${ADMIN_EMAIL}) not created in Supabase Auth yet`
            : null
          : authError.message,
    };

    const anonClient = createClient<Database>(env.url, env.publishableKey, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (
            env.publishableKey.startsWith("sb_") &&
            headers.get("Authorization") === `Bearer ${env.publishableKey}`
          ) {
            headers.delete("Authorization");
          }
          headers.set("apikey", env.publishableKey);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const [anonAppsResult, anonRpcResult] = await Promise.all([
      anonClient.from("applications").select("id").limit(1),
      anonClient.rpc("is_authorized_admin"),
    ]);

    const anonApplicationsBlocked =
      anonAppsResult.error !== null || (anonAppsResult.data?.length ?? 0) === 0;
    const anonAdminRpcBlocked = anonRpcResult.error !== null || !anonRpcResult.data;
    const rlsStatus = {
      anonApplicationsBlocked,
      anonAdminRpcBlocked,
      error:
        anonApplicationsBlocked && anonAdminRpcBlocked
          ? null
          : "Anon RLS restriction failed verification",
    };

    const allTablesOk = tableChecks.every((item) => item.exists);
    const allBucketsOk = bucketChecks.every((item) => item.exists && item.isPrivate);
    const connected =
      allTablesOk &&
      allBucketsOk &&
      authStatus.reachable &&
      rlsStatus.anonApplicationsBlocked &&
      rlsStatus.anonAdminRpcBlocked;

    return {
      checkedAt,
      configured: true,
      connected,
      missingEnvVars: [],
      geminiConfigured: env.geminiConfigured,
      tables: tableChecks,
      buckets: bucketChecks,
      authStatus,
      rlsStatus,
    };
  },
);
