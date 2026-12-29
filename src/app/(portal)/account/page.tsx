import type { Metadata } from "next";
import { Key } from "@/components/key-cut";
import { Page, Section } from "@/components/page";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/lib/current-session";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const session = await requireSession("/account");
  const rows: [string, string | undefined][] = [
    ["Name", session.name],
    ["Username", session.username],
    ["Email", session.email],
    ["Account ID", session.sub],
  ];

  return (
    <Page
      title={session.name || session.username || "Your account"}
      description="One key for every Realm app. Its teeth are cut from your account ID."
    >
      <Key seed={session.sub} className="mb-12 max-w-xl" />
      <Section
        title="Profile"
        description="What Realm apps see when you sign in to them."
      >
        <dl className="-my-3 divide-y text-sm">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[8rem_1fr]"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium break-all">{value || "Not set"}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section
        title="Session"
        description="Signing out ends your session in every Realm app that uses it."
      >
        <form action="/auth/sign-out" method="post">
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </Section>
    </Page>
  );
}
