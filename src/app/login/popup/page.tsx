import type { Metadata } from "next";
import { env } from "@/env";
import { PopupHandover } from "./popup-handover";

export const metadata: Metadata = { title: "Signing in" };

/** Where a Google or GitHub sign-in ends when it ran in a popup. */
export default function PopupPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center text-sm text-muted-foreground">
      <PopupHandover completionUrl={`${env.OIDC_ISSUER}/oidc/login/complete`} />
    </main>
  );
}
