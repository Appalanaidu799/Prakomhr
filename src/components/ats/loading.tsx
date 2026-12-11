import type { ReactElement } from "react";
import { LoaderCircle } from "lucide-react";

export function WorkspaceLoading(): ReactElement {
  return (
    <div
      className="flex min-h-screen items-center justify-center gap-3 bg-background text-muted-foreground"
      role="status"
    >
      <LoaderCircle className="animate-spin" size={20} />
      <span>Loading workspace…</span>
    </div>
  );
}
