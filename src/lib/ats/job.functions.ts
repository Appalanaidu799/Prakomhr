import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { createJobSlug, jobFormSchema, type Job } from "@/lib/ats/jobs";

const jobSelection =
  "id, job_title, department, job_description, responsibilities, qualifications, required_skills, min_experience, max_experience, location, employment_type, openings, salary_range, status, slug, created_at, updated_at, applications(count)";

export const getJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<Job>> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw new Error("You are not authorized to manage PRAKOM jobs.");
    }
    const { data, error } = await context.supabase
      .from("jobs")
      .select(jobSelection)
      .is("archived_at", null)
      .order("created_at", { ascending: false });
    if (error !== null) {
      throw new Error("Jobs could not be loaded. Please try again.");
    }
    return (data ?? []).map(({ applications, ...job }) => ({
      ...job,
      applicationCount: applications[0]?.count ?? 0,
    }));
  });

export const jobsOptions = queryOptions({
  queryKey: ["jobs"],
  queryFn: () => getJobs(),
  staleTime: 15_000,
});

export const createJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => jobFormSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ slug: string }> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw new Error("You are not authorized to create PRAKOM jobs.");
    }
    const slug = createJobSlug(data.job_title, crypto.randomUUID());
    const { error } = await context.supabase.from("jobs").insert({
      ...data,
      salary_range: data.salary_range.length > 0 ? data.salary_range : null,
      archived_at: data.status === "archived" ? new Date().toISOString() : null,
      slug,
      created_by: context.userId,
    });
    if (error !== null) {
      throw new Error("The job could not be saved. Please try again.");
    }
    return { slug };
  });

export const updateJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), values: jobFormSchema }).parse(input),
  )
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw new Error("You are not authorized to edit PRAKOM jobs.");
    }
    const { data: updated, error } = await context.supabase
      .from("jobs")
      .update({
        ...data.values,
        salary_range: data.values.salary_range.length > 0 ? data.values.salary_range : null,
        archived_at: data.values.status === "archived" ? new Date().toISOString() : null,
      })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();
    if (error !== null) {
      throw new Error("The job could not be updated. Please try again.");
    }
    if (updated === null) {
      throw new Error("This job no longer exists.");
    }
    return { id: updated.id };
  });

export const deleteJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<{ outcome: "archived" | "deleted" }> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw new Error("You are not authorized to delete PRAKOM jobs.");
    }
    const { count, error: countError } = await context.supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("job_id", data.id);
    if (countError !== null) {
      throw new Error("The job's application history could not be checked. Please try again.");
    }
    if ((count ?? 0) > 0) {
      const { error } = await context.supabase
        .from("jobs")
        .update({ status: "archived", archived_at: new Date().toISOString() })
        .eq("id", data.id);
      if (error !== null) {
        throw new Error("The job could not be archived. Please try again.");
      }
      return { outcome: "archived" };
    }
    const { error } = await context.supabase.from("jobs").delete().eq("id", data.id);
    if (error !== null) {
      throw new Error("The job could not be deleted. Please try again.");
    }
    return { outcome: "deleted" };
  });

const publicSlugSchema = z.string().trim().min(1).max(120);

export interface PublicActiveJob {
  id: string;
  job_title: string;
  department: string | null;
  job_description: string;
  responsibilities: string;
  qualifications: string;
  required_skills: string;
  min_experience: number | null;
  max_experience: number | null;
  location: string | null;
  employment_type: string;
  openings: number;
  salary_range: string | null;
  status: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export const getPublicJob = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: publicSlugSchema }).parse(input))
  .handler(async ({ data }): Promise<PublicActiveJob | null> => {
    const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
    const key =
      process.env["SUPABASE_PUBLISHABLE_KEY"] ??
      process.env["SUPABASE_ANON_KEY"] ??
      process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
      process.env["VITE_SUPABASE_ANON_KEY"];
    if (url === undefined || url === "" || key === undefined || key === "") {
      return null;
    }
    const supabasePublic = createClient<Database>(url.replace(/\/+$/u, ""), key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data: rows, error } = await supabasePublic.rpc("get_public_active_job", {
      p_slug: data.slug,
    });
    if (error !== null || rows === null || rows.length === 0) {
      return null;
    }
    return rows[0] ?? null;
  });

export function publicJobOptions(slug: string): ReturnType<typeof queryOptions<PublicActiveJob | null>> {
  return queryOptions({
    queryKey: ["public-job", slug],
    queryFn: () => getPublicJob({ data: { slug } }),
    staleTime: 60_000,
  });
}
