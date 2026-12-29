import type { Metadata } from "next";
import { Page } from "@/components/page";
import { portalAbility } from "@/lib/admin-api";
import { requireSession } from "@/lib/current-session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin | Realm Accounts" },
};

const subjects = ["portal:Role", "portal:User", "portal:AuditLog"] as const;

// Adds no element of its own: page transitions need <Page> to be the outermost one.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession("/admin");
  const ability = await portalAbility();
  if (subjects.some((subject) => ability.can("read", subject))) return children;

  return (
    <Page
      title="No administrative access"
      description="Your account cannot manage roles or users. Ask a Realm administrator if you need to."
    />
  );
}
