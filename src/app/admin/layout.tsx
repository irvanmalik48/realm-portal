import type { Metadata } from "next";
import Link from "next/link";
import { portalAbility } from "@/lib/admin-api";
import { requireSession } from "@/lib/current-session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin | Realm Accounts" },
};

const sections = [
  { href: "/admin/roles", label: "Roles", subject: "portal:Role" },
  { href: "/admin/users", label: "Users", subject: "portal:User" },
  { href: "/admin/audit", label: "Audit log", subject: "portal:AuditLog" },
] as const;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession("/admin");
  const ability = await portalAbility();
  const visible = sections.filter((s) => ability.can("read", s.subject));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Realm Accounts</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Access control
          </h1>
        </div>
        <nav className="flex gap-1 text-sm">
          {visible.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-md px-3 py-1.5 hover:bg-muted"
            >
              {s.label}
            </Link>
          ))}
          <Link
            href="/account"
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted"
          >
            Your account
          </Link>
        </nav>
      </header>
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Your account has no administrative access. Ask a Realm administrator
          if you need it.
        </p>
      ) : (
        children
      )}
    </div>
  );
}
