import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ViewTransition } from "react";
import { Avatar } from "@/components/avatar";
import { Key } from "@/components/key-cut";
import { LoadError, Page } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pictureUrl } from "@/lib/account";
import { adminApi, type UserSummary } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const result = await adminApi<{ users: UserSummary[]; total: number }>(
    `/users?limit=50&search=${encodeURIComponent(q)}`,
  );

  return (
    <Page
      title="Users"
      description="Open a user to see their roles and overrides, or to test what they can do."
    >
      <Form action="/admin/users" className="mb-6 flex max-w-xl gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Name, username or email"
            aria-label="Search users"
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </Form>

      {!result.ok ? (
        <LoadError>{result.error}</LoadError>
      ) : (
        // Same page, other results: cross-fade the list and leave the rest in place
        <ViewTransition key={q} enter="fade-in" exit="fade-out" default="none">
          <div>
            {result.data.users.length === 0 ? (
              <p className="border-t py-10 text-sm text-muted-foreground">
                {q
                  ? `No users match “${q}”. Try part of a name or an email.`
                  : "No users yet."}
              </p>
            ) : (
              <ul className="divide-y border-y">
                {result.data.users.map((user) => (
                  <li key={user.id}>
                    <Link
                      href={`/admin/users/${user.id}`}
                      transitionTypes={["nav-forward"]}
                      className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 rounded-md py-3 text-sm outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_9rem] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_7.5rem_9rem]"
                    >
                      <ViewTransition
                        name={`user-${user.id}`}
                        share="morph"
                        default="none"
                      >
                        <Avatar
                          name={user.full_name || user.username}
                          url={pictureUrl(user.avatar_url)}
                        />
                      </ViewTransition>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {user.full_name}
                        </span>
                        <span className="block truncate text-muted-foreground">
                          @{user.username}
                        </span>
                      </span>
                      <span className="hidden truncate text-muted-foreground md:block">
                        {user.email}
                      </span>
                      <Key
                        seed={user.id}
                        className="hidden translate-x-3 opacity-0 transition duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:translate-x-0 lg:block"
                      />
                      <span className="flex justify-end gap-1">
                        {user.is_active ? null : (
                          <Badge variant="destructive">Deactivated</Badge>
                        )}
                        {user.two_factor_enabled ? (
                          <Badge variant="secondary">2FA</Badge>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {result.data.total > result.data.users.length ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Showing {result.data.users.length} of {result.data.total} users.
                Search to narrow the list.
              </p>
            ) : null}
          </div>
        </ViewTransition>
      )}
    </Page>
  );
}
