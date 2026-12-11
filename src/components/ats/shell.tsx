import { useState } from "react";
import type { ReactElement } from "react";
import { Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  UsersRound,
  UserRoundCheck,
  UserRoundX,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_EMAIL } from "@/lib/ats/access";
import { Brand } from "./brand";

const navigation = [
  { to: "/dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/jobs", title: "Job Management", icon: BriefcaseBusiness },
  { to: "/applications", title: "All Applications", icon: UsersRound },
  { to: "/shortlisted", title: "Shortlisted Candidates", icon: UserRoundCheck },
  { to: "/not-shortlisted", title: "Not Shortlisted Candidates", icon: UserRoundX },
  { to: "/reports", title: "Reports", icon: ChartNoAxesCombined },
  { to: "/settings", title: "Settings", icon: Settings },
] satisfies ReadonlyArray<{
  to:
    | "/dashboard"
    | "/jobs"
    | "/applications"
    | "/shortlisted"
    | "/not-shortlisted"
    | "/reports"
    | "/settings";
  title: string;
  icon: typeof LayoutDashboard;
}>;

export function RecruitmentShell(): ReactElement {
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const current = navigation.find((item) => item.to === pathname);
  async function signOut(): Promise<void> {
    setSigningOut(true);
    setError("");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError !== null) {
        setError("Sign out failed. Please try again.");
        return;
      }
      await navigate({ to: "/auth", replace: true });
    } catch {
      setError("Sign out failed. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }
  return (
    <div
      className={`workspace${collapsed ? " workspace-collapsed" : ""}${mobileOpen ? " workspace-mobile-open" : ""}`}
    >
      {mobileOpen && (
        <Button
          variant="ghost"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => {
            setMobileOpen(false);
          }}
        />
      )}
      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <Brand compact />
          <Button
            variant="ghost"
            size="icon"
            className="mobile-close"
            aria-label="Close navigation"
            onClick={() => {
              setMobileOpen(false);
            }}
          >
            <X />
          </Button>
        </div>
        <div className="sidebar-workspace">
          <span className="status-dot" /> <span>RECRUITMENT WORKSPACE</span>
        </div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <Button
              key={item.to}
              variant="ghost"
              asChild
              className={`sidebar-link${pathname === item.to ? " sidebar-link-active" : ""}`}
            >
              <Link
                to={item.to}
                title={item.title}
                onClick={() => {
                  setMobileOpen(false);
                }}
                aria-current={pathname === item.to ? "page" : undefined}
              >
                <item.icon size={19} strokeWidth={1.7} />
                <span>{item.title}</span>
                {pathname === item.to && <ChevronRight className="sidebar-active-arrow" />}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-private">
            <ShieldCheck size={17} />
            <div>
              Private & secure<span>PRAKOM internal workspace</span>
            </div>
          </div>
          {error.length > 0 && (
            <p role="alert" className="sidebar-error">
              {error}
            </p>
          )}
          <Button
            variant="ghost"
            className="sidebar-link sidebar-logout"
            disabled={signingOut}
            title="Logout"
            onClick={() => {
              void signOut();
            }}
          >
            {signingOut ? <LoaderCircle className="animate-spin" /> : <LogOut size={19} />}
            <span>{signingOut ? "Signing out…" : "Logout"}</span>
          </Button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-header">
          <div className="header-breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              className="desktop-sidebar-toggle"
              title={collapsed ? "Expand navigation" : "Collapse navigation"}
              aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
              onClick={() => {
                setCollapsed(!collapsed);
              }}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="mobile-sidebar-toggle"
              aria-label="Open navigation"
              onClick={() => {
                setMobileOpen(true);
              }}
            >
              <Menu />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{current?.title ?? "Dashboard"}</strong>
          </div>
          <div className="header-admin">
            <div className="admin-avatar">PA</div>
            <div>
              Admin<span>{ADMIN_EMAIL}</span>
            </div>
          </div>
        </header>
        <main className="workspace-content">
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <span>© {new Date().getFullYear()} PRAKOM uPVC Windows & Doors</span>
          <span>
            <ShieldCheck size={12} />
            Internal recruitment workspace
          </span>
        </footer>
      </div>
    </div>
  );
}
