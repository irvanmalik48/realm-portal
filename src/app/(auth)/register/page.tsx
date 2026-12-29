import type { Metadata } from "next";
import { env } from "@/env";
import { getLoginRequest } from "@/lib/realm-api";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ authRequestID?: string }>;
}) {
  const { authRequestID } = await searchParams;
  const request = authRequestID ? await getLoginRequest(authRequestID) : null;
  const toPortal =
    request !== null &&
    request !== "unavailable" &&
    request.client_id === env.PORTAL_CLIENT_ID;
  return <RegisterForm authRequestId={authRequestID} toPortal={toPortal} />;
}
