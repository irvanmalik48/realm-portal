import { Button } from "@/components/ui/button";
import { type AccountSection, signInAgainUrl } from "@/lib/sign-in-again";

/** Offered when a change needs a recent sign-in. A plain link, as it leaves the portal. */
export function SignInAgain({ section }: { section: AccountSection }) {
  return (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<a href={signInAgainUrl(section)} />}
    >
      Sign in again
    </Button>
  );
}
