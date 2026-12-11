import { useRef, useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CircleHelp, LoaderCircle, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { suggestAccessTroubleshooting } from "@/lib/ats/troubleshooting.functions";
import { troubleshootingInput } from "@/lib/ats/troubleshooting";

export function AccessTroubleshooting(): ReactElement {
  const suggest = useServerFn(suggestAccessTroubleshooting);
  const busy = useRef(false);
  const [issue, setIssue] = useState("");
  const [pending, setPending] = useState(false);
  const [advice, setAdvice] = useState("");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy.current) {
      return;
    }
    const input = troubleshootingInput.safeParse({ issue });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? "Check your issue description.");
      return;
    }
    busy.current = true;
    setPending(true);
    setError("");
    setAdvice("");
    setReference("");
    try {
      const result = await suggest({ data: input.data });
      setAdvice(result.advice);
      setError(result.error);
      setReference(result.reference);
    } catch {
      setError(
        "Advice could not be retrieved. Check your admin session and connection. Your issue has been kept; no automatic retry was made.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <section
      className="mt-10 max-w-[840px] border-t border-border pt-7"
      aria-labelledby="access-help-heading"
    >
      <div className="flex items-center gap-3">
        <CircleHelp className="size-5 shrink-0 text-primary" />
        <h2 id="access-help-heading" className="text-base font-bold">
          Sign-in & access help
        </h2>
        <span className="ml-auto text-xs font-semibold text-muted-foreground">AI ADVICE</span>
      </div>
      <form
        className="mt-6"
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <label htmlFor="access-issue" className="mb-2 block text-xs font-semibold">
          What happened?
        </label>
        <textarea
          id="access-issue"
          value={issue}
          onChange={(event) => {
            setIssue(event.target.value);
          }}
          placeholder="For example: I can sign in, but opening Dashboard returns me to the sign-in page."
          rows={5}
          maxLength={3000}
          required
          disabled={pending}
          aria-describedby="access-privacy"
          className="block min-h-32 w-full resize-y rounded-md border border-input bg-card p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
        />
        <div className="mt-2 flex items-start justify-between gap-4 text-xs text-muted-foreground">
          <p id="access-privacy" className="flex items-start gap-2">
            <ShieldCheck className="size-4 shrink-0" />
            Do not include passwords, tokens, or candidate information.
          </p>
          <span className="shrink-0 tabular-nums">{issue.length}/3,000</span>
        </div>
        <Button type="submit" disabled={pending || issue.trim().length === 0} className="mt-5">
          {pending ? <LoaderCircle className="animate-spin" /> : <Send />}
          {pending ? "Reviewing issue…" : "Suggest troubleshooting steps"}
        </Button>
      </form>
      <div aria-live="polite" aria-busy={pending}>
        {pending && (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            Reviewing PRAKOM’s sign-in and access requirements…
          </p>
        )}
        {error.length > 0 && (
          <p role="alert" className="mt-5 text-sm leading-relaxed text-destructive">
            {error}
          </p>
        )}
        {advice.length > 0 && (
          <div className="mt-7 border-t border-border pt-5">
            <h3 className="text-sm font-bold">Suggested next steps</h3>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7">{advice}</p>
            <p className="mt-5 text-xs text-muted-foreground">
              AI suggestions may be incorrect. No passwords or permissions have been changed.
            </p>
          </div>
        )}
        {reference.length > 0 && (
          <p className="mt-3 break-all text-xs text-muted-foreground">
            Request reference: {reference}
          </p>
        )}
      </div>
    </section>
  );
}
