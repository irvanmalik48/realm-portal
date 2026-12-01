import { KeyRound } from "lucide-react";

/** Centered frame shared by the sign-in and signed-out pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <KeyRound className="size-4" aria-hidden />
        Realm Accounts
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
