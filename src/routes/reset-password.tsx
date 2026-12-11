import { useEffect, useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/ats/metadata";
import { Brand } from "@/components/ats/brand";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => pageHead("Reset Password", "Set a new password for PRAKOM ATS."),
  component: ResetPassword,
});

function ResetPassword(): ReactElement {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
      }
    });
    async function check(): Promise<void> {
      const { data: current } = await supabase.auth.getSession();
      if (current.session !== null) {
        setReady(true);
      }
    }
    void check();
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError !== null) {
      setError("Could not update the password. Request a new reset link.");
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <Brand compact />
      </header>
      <main className="login-main">
        <section className="login-card" aria-labelledby="reset-heading">
          <h2 id="reset-heading">Set a new password</h2>
          {ready ? (
            <form
              onSubmit={(event) => {
                void submit(event);
              }}
            >
              <label htmlFor="new-password">New password</label>
              <div className="login-field">
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                  }}
                />
              </div>
              <label htmlFor="confirm-password">Confirm password</label>
              <div className="login-field">
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => {
                    setConfirm(event.target.value);
                  }}
                />
              </div>
              {error.length > 0 && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <Button className="login-submit" type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save password"}
              </Button>
            </form>
          ) : (
            <p className="login-subtitle">
              Open this page from the reset link in your email.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
