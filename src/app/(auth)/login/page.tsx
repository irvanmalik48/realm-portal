import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth-shell";
import { env } from "@/env";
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
      <AuthHeading title="Sign-in is unavailable">
        Realm cannot be reached right now. Reload this page in a moment.
      </AuthHeading>
    );
  }

  if (!authRequestID || !request) {
    return (
      <AuthHeading title="This sign-in link has expired">
        Go back to the app you were using and sign in from there again.
      </AuthHeading>
    );
  }

  return (
    <SignInForm
      // A popup sign-in can come back with a code step or an error: start the form over
      key={`${request.second_factor_pending}-${error}`}
      authRequestId={authRequestID}
      clientName={request.client_name}
      loginHint={request.login_hint}
      requiresMfa={request.requires_mfa}
      providers={providerLinks(authRequestID, request.providers)}
      toPortal={request.client_id === env.PORTAL_CLIENT_ID}
      completionUrl={`${env.OIDC_ISSUER}/oidc/login/complete`}
      secondFactorPending={Boolean(request.second_factor_pending)}
      notice={loginErrorMessage(error)}
    />
  );
}
