import { KeyRound } from "lucide-react";
import { cookies } from "next/headers";
import { KeyArrival } from "@/components/key-arrival";
import { PortalNav } from "@/components/portal-nav";
import { portalAbility } from "@/lib/admin-api";
import { ARRIVAL_COOKIE } from "@/lib/arrival";
import { requireSession } from "@/lib/current-session";

const sections = [
  { href: "/admin/roles", label: "Roles", subject: "portal:Role" },
  { href: "/admin/users", label: "Users", subject: "portal:User" },
  { href: "/admin/audit", label: "Audit log", subject: "portal:AuditLog" },
] as const;

/** Shared by the account and admin pages, so the header stays put between them. */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession("/account");
  const ability = await portalAbility();
  const justSignedIn = (await cookies()).has(ARRIVAL_COOKIE);
  const items = [
    { href: "/account", label: "Your account" },
    ...sections
      .filter((s) => ability.can("read", s.subject))
      .map(({ href, label }) => ({ href, label })),
  ];

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header
        style={{ viewTransitionName: "site-header" }}
        className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col justify-between gap-x-8 px-5 sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-center gap-2.5 pt-3.5 font-semibold tracking-tight sm:pt-0">
            <KeyRound className="size-5" aria-hidden />
            Realm Accounts
          </div>
          <PortalNav items={items} />
        </div>
      </header>
      {children}
      {justSignedIn ? <KeyArrival /> : null}
    </div>
  );
}
