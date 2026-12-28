import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
        <Card>
          <CardHeader>
            <CardTitle>Sign-in is unavailable</CardTitle>
            <CardDescription>
              Realm cannot be reached right now. Reload this page in a moment.
            </CardDescription>
          </CardHeader>
        </Card>
      </AuthShell>
    );
  }

  if (!authRequestID || !request) {
    return (
      <AuthShell>
        <Card>
          <CardHeader>
            <CardTitle>This sign-in link has expired</CardTitle>
            <CardDescription>
              Go back to the app you were using and sign in from there again.
            </CardDescription>
          </CardHeader>
        </Card>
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
