import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Database, LoaderCircle, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { testSupabaseConnection } from "@/lib/ats/connection.functions";
import type { SupabaseConnectionReport } from "@/lib/ats/connection.functions";

export function SupabaseConnectionPanel({
  compact = false,
}: {
  readonly compact?: boolean;
}): ReactElement {
  const runTest = useServerFn(testSupabaseConnection);
  const [report, setReport] = useState<SupabaseConnectionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestError, setRequestError] = useState("");

  const verify = useCallback(async (): Promise<void> => {
    setLoading(true);
    setRequestError("");
    try {
      const result = await runTest();
      setReport(result);
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not check Supabase connection.",
      );
    } finally {
      setLoading(false);
    }
  }, [runTest]);

  useEffect(() => {
    void verify();
  }, [verify]);

  return (
    <section
      className={compact ? "mt-6 w-full max-w-[440px]" : "mt-10 max-w-[840px] border-t border-border pt-7"}
      aria-labelledby="supabase-connection-heading"
    >
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="size-4 shrink-0 text-primary" />
            <h2 id="supabase-connection-heading" className="text-sm font-bold text-foreground">
              Supabase connection status
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              void verify();
            }}
          >
            {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Test Connection
          </Button>
        </div>

        {requestError.length > 0 && (
          <p role="alert" className="mt-3 text-xs text-destructive">
            {requestError}
          </p>
        )}

        {report !== null && !report.configured && (
          <div className="mt-4 rounded-md border border-border bg-muted p-3.5 text-xs text-foreground">
            <div className="flex items-center gap-2 font-bold text-primary">
              <ShieldAlert className="size-4 shrink-0" />
              Supabase environment variables required
            </div>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">
              Configure your new Supabase project credentials in environment variables before running
              the live connection check:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 font-mono text-[11px] text-foreground">
              {report.missingEnvVars.map((envVar) => (
                <li key={envVar}>{envVar}</li>
              ))}
            </ul>
          </div>
        )}

        {report !== null && report.configured && (
          <div className="mt-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              {report.connected ? (
                <>
                  <CheckCircle2 className="size-4 text-[var(--status-green)]" />
                  <span className="text-[var(--status-green)]">
                    Connected to Supabase (6 tables, 2 private buckets, RLS verified)
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="size-4 text-destructive" />
                  <span className="text-destructive">
                    Connected to Supabase project, but schema/bucket setup is incomplete
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {report.tables.map((table) => (
                <div
                  key={table.table}
                  className="flex items-center justify-between rounded border border-border bg-background px-2.5 py-1.5"
                >
                  <span className="font-mono text-[11px]">{table.table}</span>
                  <span className="tabular-nums text-[11px] text-muted-foreground">
                    {table.exists ? `${table.rowCount ?? 0} rows` : "Missing"}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {report.buckets.map((bucket) => (
                <div
                  key={bucket.bucket}
                  className="flex items-center justify-between rounded border border-border bg-background px-2.5 py-1.5"
                >
                  <span className="font-mono text-[11px]">bucket:{bucket.bucket}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {bucket.exists ? (bucket.isPrivate ? "Private" : "Public (fix)") : "Missing"}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded border border-border bg-background px-3 py-2 text-[11px] text-muted-foreground">
              <div>
                Auth service: {report.authStatus.reachable ? "Reachable" : "Unreachable"} · Admin
                account:{" "}
                {report.authStatus.adminUserExists
                  ? report.authStatus.adminEmailConfirmed
                    ? "Confirmed"
                    : "Pending confirmation"
                  : "Not created yet"}
              </div>
              <div className="mt-1">
                RLS protection:{" "}
                {report.rlsStatus.anonApplicationsBlocked && report.rlsStatus.anonAdminRpcBlocked
                  ? "Verified (anon access blocked)"
                  : "Check RLS policies"}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
