import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface RecentApplicationRow {
  id: string;
  candidate_name: string;
  email: string;
  ats_score: number | null;
  selection_status: string;
  created_at: string;
  jobs: { job_title: string } | null;
}

export interface RecruitmentOverviewData {
  counts: Array<number>;
  recent: Array<RecentApplicationRow>;
}

export const getRecruitmentOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RecruitmentOverviewData> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw new Error("You are not authorized to access PRAKOM recruitment records.");
    }
    const results = await Promise.all([
      context.supabase
        .from("jobs")
        .select("id", { count: "exact", head: true })
        .is("archived_at", null),
      context.supabase
        .from("jobs")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .is("archived_at", null),
      context.supabase.from("applications").select("id", { count: "exact", head: true }),
      context.supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("screening_status", "screened"),
      context.supabase.from("shortlisted_candidates").select("id", { count: "exact", head: true }),
      context.supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("selection_status", "not_shortlisted"),
      context.supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("screening_status", "pending"),
    ]);
    if (results.some((result) => result.error !== null)) {
      throw new Error("Recruitment totals could not be loaded. Please try again.");
    }
    const counts = results.map((result) => result.count ?? 0);
    const { data: recent, error: recentError } = await context.supabase
      .from("applications")
      .select("id, candidate_name, email, ats_score, selection_status, created_at, jobs(job_title)")
      .order("created_at", { ascending: false })
      .limit(5);
    if (recentError !== null) {
      throw new Error("Recent applications could not be loaded. Please try again.");
    }
    return { counts, recent: recent ?? [] };
  });

export const recruitmentOverviewOptions = queryOptions({
  queryKey: ["recruitment-overview"],
  queryFn: () => getRecruitmentOverview(),
  staleTime: 30_000,
});
