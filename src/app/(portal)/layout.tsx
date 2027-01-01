import { KeyRound, LogOut } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { KeyArrival } from "@/components/key-arrival";
import { PortalNav } from "@/components/portal-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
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
        className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md pointer-coarse:bg-background"
      >
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-x-3 px-5 sm:gap-x-6 lg:px-8">
          <Link
            href="/account"
            transitionTypes={["nav-back"]}
            className="flex shrink-0 items-center gap-2.5 rounded-sm font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <KeyRound className="size-5" aria-hidden />
            <span className="max-sm:sr-only">Realm Accounts</span>
          </Link>
          <PortalNav items={items} />
          <form action="/auth/sign-out" method="post" className="ml-auto">
            <Button type="submit" variant="ghost" size="sm">
              <LogOut aria-hidden />
              <span className="max-sm:sr-only">Sign out</span>
            </Button>
          </form>
        </div>
      </header>
      {children}
      <SiteFooter />
      {justSignedIn ? <KeyArrival /> : null}
    </div>
  );
}
