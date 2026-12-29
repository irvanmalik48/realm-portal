import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ authRequestID?: string }>;
}) {
  const { authRequestID } = await searchParams;
  return <RegisterForm authRequestId={authRequestID} />;
}
