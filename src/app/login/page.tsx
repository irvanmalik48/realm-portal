import type { Metadata } from "next";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import {
  getLoginRequest,
  loginErrorMessage,
  providerLinks,
} from "@/lib/realm-api";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

// realm-api sends the browser here with ?authRequestID=... when an app asks it to sign
// someone in and there is no usable SSO session.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ authRequestID?: string; error?: string }>;
}) {
  const { authRequestID, error } = await searchParams;
  const request = authRequestID ? await getLoginRequest(authRequestID) : null;

  if (request === "unavailable") {
    return (
      <AuthShell>
        <AuthHeading title="Sign-in is unavailable">
          Realm cannot be reached right now. Reload this page in a moment.
        </AuthHeading>
      </AuthShell>
    );
  }

  if (!authRequestID || !request) {
    return (
      <AuthShell>
        <AuthHeading title="This sign-in link has expired">
          Go back to the app you were using and sign in from there again.
        </AuthHeading>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <SignInForm
        authRequestId={authRequestID}
        clientName={request.client_name}
        loginHint={request.login_hint}
        requiresMfa={request.requires_mfa}
        providers={providerLinks(authRequestID, request.providers)}
        secondFactorPending={Boolean(request.second_factor_pending)}
        notice={loginErrorMessage(error)}
      />
    </AuthShell>
  );
}
