import { useEffect, useState } from "react";
import type { SubmitEvent, ReactElement } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { Brand } from "./brand";
import { isAdminEmail } from "@/lib/ats/access";
import { SupabaseConnectionPanel } from "./supabase-connection-panel";

export function LoginScreen(): ReactElement {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    let active = true;
    async function restore(): Promise<void> {
      if (!supabaseReady) {
        return;
      }
      const { data } = await supabase.auth.getUser();
      if (data.user !== null && active) {
        const { data: allowed } = await supabase.rpc("is_authorized_admin");
        if (allowed === true && active) {
          await navigate({ to: "/dashboard", replace: true });
        }
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [navigate, supabaseReady]);

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    if (!supabaseReady) {
      setError("Supabase is not configured yet. Set your Supabase environment variables first.");
      return;
    }
    if (email.trim().length === 0 || password.length === 0) {
      setError("Enter your email address and password.");
      return;
    }
    setPending(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError !== null || data.user === null) {
        setError("Incorrect email or password.");
        return;
      }
      const { data: allowed, error: accessError } = await supabase.rpc("is_authorized_admin");
      if (accessError !== null || !allowed || !isAdminEmail(data.user.email)) {
        await queryClient.cancelQueries();
        queryClient.clear();
        await supabase.auth.signOut();
        setError("This account is not authorized to access PRAKOM ATS.");
        return;
      }
      await navigate({ to: "/dashboard", replace: true });
    } catch {
      setError("We could not connect to Supabase. Please check your configuration.");
    } finally {
      setPending(false);
    }
  }

  async function forgot(): Promise<void> {
    setError("");
    setNotice("");
    if (!supabaseReady) {
      setError("Supabase is not configured yet.");
      return;
    }
    if (email.trim().length === 0) {
      setError("Enter your email address first, then choose Forgot password.");
      return;
    }
    if (isAdminEmail(email.trim())) {
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    }
    setNotice("If this account is authorized, a password reset link has been sent to the email.");
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <Brand compact />
        <div className="login-header-label">
          <span className="status-dot" />
          Recruitment workspace
        </div>
      </header>
      <main className="login-main">
        <div className="login-intro">
          <span className="eyebrow">PRAKOM APPLICANT TRACKING SYSTEM</span>
          <h1>
            A better team.
            <br />
            <span>A stronger foundation.</span>
          </h1>
        </div>
        <section className="login-card" aria-labelledby="welcome-heading">
          <div className="login-card-top">
            <div className="login-lock">
              <LockKeyhole size={23} strokeWidth={1.7} />
            </div>
            <span className="access-label">ADMIN ACCESS</span>
          </div>
          <h2 id="welcome-heading">Welcome back</h2>
          <p className="login-subtitle">Sign in to your recruitment workspace.</p>
          <form
            onSubmit={(event) => {
              void submit(event);
            }}
          >
            <label htmlFor="email">Email address</label>
            <div className="login-field">
              <Mail size={18} />
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                }}
              />
            </div>
            <label htmlFor="password">Password</label>
            <div className="login-field">
              <LockKeyhole size={18} />
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={visible ? "Hide password" : "Show password"}
                title={visible ? "Hide password" : "Show password"}
                onClick={() => {
                  setVisible(!visible);
                }}
              >
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            <Button
              type="button"
              variant="link"
              className="px-0 h-auto self-end"
              onClick={() => {
                void forgot();
              }}
            >
              Forgot password?
            </Button>
            {notice.length > 0 && <p role="status">{notice}</p>}
            {error.length > 0 && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button className="login-submit" type="submit" disabled={pending}>
              {pending ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight />
                </>
              )}
            </Button>
          </form>
          <div className="login-security">
            <ShieldCheck size={16} />
            <span>Secure access. Authorized personnel only.</span>
          </div>
        </section>
        <SupabaseConnectionPanel compact />
        <div className="login-contact">
          Need access assistance?{" "}
          <a href="mailto:hr@prakom.in">
            Contact PRAKOM HR <ArrowRight size={13} />
          </a>
        </div>
      </main>
      <footer className="login-footer">
        <span>© {new Date().getFullYear()} PRAKOM uPVC Windows & Doors</span>
        <span>FOR QUALITY HOMES</span>
        <a href="tel:9100107843">9100107843</a>
      </footer>
    </div>
  );
}
