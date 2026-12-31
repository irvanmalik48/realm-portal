"use client";

import { CircleCheck, Loader2, ShieldCheck, ShieldX } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AccountState } from "@/app/(portal)/account/actions";
import type { ActionState } from "@/app/(portal)/admin/actions";
import { SignInAgain } from "@/components/sign-in-again";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type State = ActionState & AccountState;

type Props = {
  action: (state: State, form: FormData) => Promise<State>;
  hidden?: Record<string, string>;
  submitLabel: string;
  variant?: "default" | "outline" | "destructive";
  inline?: boolean;
  /** Asked before submitting, for actions that cannot be undone. */
  confirmation?: string;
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
  confirmation,
  className,
  children,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const sim = state.simulation;
  const formRef = useRef<HTMLFormElement>(null);

  const [unconfirmed, setUnconfirmed] = useState<FormData | null>(null);
  const send = (data: FormData) => startTransition(() => formAction(data));

  // React clears a form after its action runs, even when the action reports an error.
  // Submitting by hand keeps what was typed until the action succeeds.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (confirmation) setUnconfirmed(data);
    else send(data);
  };

  useEffect(() => {
    if (state.message) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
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
      {state.signInAgain && !inline ? (
        <div>
          <SignInAgain section={state.signInAgain} />
        </div>
      ) : null}
      {state.message && !inline ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CircleCheck className="size-4" aria-hidden />
          {state.message}
        </p>
      ) : null}
      {sim ? (
        <div className="border-l-2 border-primary pl-4 text-sm">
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
      {confirmation ? (
        <AlertDialog
          open={unconfirmed !== null}
          onOpenChange={(open) => {
            if (!open) setUnconfirmed(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{submitLabel}?</AlertDialogTitle>
              <AlertDialogDescription className="break-words">
                {confirmation}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                onClick={() => {
                  if (unconfirmed) send(unconfirmed);
                  setUnconfirmed(null);
                }}
              >
                {submitLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
      {state.error && inline ? (
        <span className="text-xs text-destructive">{state.error}</span>
      ) : null}
      {state.signInAgain && inline ? (
        <SignInAgain section={state.signInAgain} />
      ) : null}
    </form>
  );
}
