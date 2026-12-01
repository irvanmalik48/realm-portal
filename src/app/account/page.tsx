import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { portalAbility } from "@/lib/admin-api";
import { requireSession } from "@/lib/current-session";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const session = await requireSession("/account");
  const ability = await portalAbility();
  const isAdmin = ["portal:Role", "portal:User", "portal:AuditLog"].some(
    (subject) => ability.can("read", subject),
  );
  const rows: [string, string | undefined][] = [
    ["Name", session.name],
    ["Username", session.username],
    ["Email", session.email],
    ["Account ID", session.sub],
  ];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Realm Accounts</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Your account
          </h1>
        </div>
        {isAdmin ? (
          <Link
            href="/admin"
            className="rounded-md px-3 py-1.5 text-sm hover:bg-muted"
          >
            Access control
          </Link>
        ) : null}
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            This is what Realm apps see when you sign in to them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-3 text-sm">
            {rows.map(([label, value], i) => (
              <div key={label} className="flex flex-col gap-3">
                {i > 0 ? <Separator /> : null}
                <div className="grid grid-cols-[8rem_1fr] gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-all font-medium">
                    {value || "Not set"}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </CardContent>
        <CardFooter>
          <form action="/auth/sign-out" method="post">
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </CardFooter>
      </Card>
    </main>
  );
}
