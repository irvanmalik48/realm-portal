"use client";

import { CircleCheck, Loader2, ShieldCheck, ShieldX } from "lucide-react";
import { useActionState } from "react";
import type { ActionState } from "@/app/admin/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  hidden?: Record<string, string>;
  submitLabel: string;
  variant?: "default" | "outline" | "destructive";
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
};

/** A server-action form that shows the action's error, message or simulation result. */
export function ActionForm({
  action,
  hidden,
  submitLabel,
  variant = "default",
  inline,
  className,
  children,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const sim = state.simulation;

  return (
    <form
      action={formAction}
      className={cn(
        inline ? "inline-flex items-center gap-2" : "flex flex-col gap-4",
        className,
      )}
    >
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      {state.error && !inline ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      {state.message && !inline ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CircleCheck className="size-4" aria-hidden />
          {state.message}
        </p>
      ) : null}
      {sim ? (
        <div className="rounded-md border p-3 text-sm">
          <p className="flex items-center gap-2 font-medium">
            {sim.allowed ? (
              <ShieldCheck className="size-4" aria-hidden />
            ) : (
              <ShieldX className="size-4" aria-hidden />
            )}
            {sim.allowed ? "Allowed" : "Denied"}
            <span className="font-normal text-muted-foreground">
              ({sim.ruleCount} rules evaluated)
            </span>
          </p>
          <p className="mt-2 text-muted-foreground">
            {sim.rule
              ? "Deciding rule:"
              : "No rule matched, so access is denied by default."}
          </p>
          {sim.rule ? (
            <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 font-mono text-xs">
              {JSON.stringify(sim.rule, null, 2)}
            </pre>
          ) : null}
        </div>
      ) : null}
      <div className={cn(!inline && "flex")}>
        <Button
          type="submit"
          variant={variant}
          size={inline ? "sm" : "default"}
          disabled={pending}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {submitLabel}
        </Button>
      </div>
      {state.error && inline ? (
        <span className="text-xs text-destructive">{state.error}</span>
      ) : null}
    </form>
  );
}
