import { AuthShell } from "@/components/auth-shell";

/** Kept across the signed-out pages, so only the form moves between them. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthShell>{children}</AuthShell>;
}
