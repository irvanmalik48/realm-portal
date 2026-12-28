import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>
          Open a user to see their roles and overrides, or to test what they can
          do.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex gap-2" action="/admin/users">
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by name, username or email"
            aria-label="Search users"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        {!result.ok ? (
          <p className="text-sm text-destructive">{result.error}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground">
                    {q ? "No users match this search." : "No users."}
                  </TableCell>
                </TableRow>
              ) : null}
              {result.data.users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="font-medium hover:underline"
                    >
                      {user.full_name}
                    </Link>
                    <span className="ml-2 text-muted-foreground">
                      @{user.username}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell className="flex gap-1">
                    {user.is_active ? null : (
                      <Badge variant="destructive">deactivated</Badge>
                    )}
                    {user.two_factor_enabled ? (
                      <Badge variant="secondary">2FA</Badge>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {result.ok && result.data.total > result.data.users.length ? (
          <p className="text-sm text-muted-foreground">
            Showing {result.data.users.length} of {result.data.total} users.
            Search to narrow the list.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
