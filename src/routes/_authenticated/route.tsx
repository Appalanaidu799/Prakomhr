import { createFileRoute, redirect } from "@tanstack/react-router";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { RecruitmentShell } from "@/components/ats/shell";
import { WorkspaceLoading } from "@/components/ats/loading";

let initialGateResolved = false;

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: WorkspaceLoading,
  beforeLoad: async () => {
    if (!isSupabaseConfigured()) {
      throw redirect({ to: "/auth", replace: true });
    }
    if (!initialGateResolved) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 50);
      });
      initialGateResolved = true;
    }
    const { data, error } = await supabase.auth.getUser();
    if (error !== null || data.user === null) {
      throw redirect({ to: "/auth", replace: true });
    }
    const { data: allowed, error: accessError } = await supabase.rpc("is_authorized_admin");
    if (accessError !== null || !allowed) {
      throw redirect({ to: "/auth", replace: true });
    }
    return { user: data.user };
  },
  component: RecruitmentShell,
});
