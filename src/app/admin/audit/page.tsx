import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type AuditEntry, adminApi } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage() {
  const result = await adminApi<{ entries: AuditEntry[] }>("/audit?limit=200");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit log</CardTitle>
        <CardDescription>
          Every change to roles, assignments and overrides, newest first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!result.ok ? (
          <p className="text-sm text-destructive">{result.error}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When (UTC)</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>What</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    No changes yet.
                  </TableCell>
                </TableRow>
              ) : null}
              {result.data.entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {new Date(entry.created_at)
                      .toISOString()
                      .slice(0, 19)
                      .replace("T", " ")}
                  </TableCell>
                  <TableCell>
                    {entry.actor_name ? `@${entry.actor_name}` : "Unknown"}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs">{entry.action}</span>
                    {entry.target_type === "user" ? (
                      <Link
                        href={`/admin/users/${entry.target_id}`}
                        className="ml-2 text-xs hover:underline"
                      >
                        user
                      </Link>
                    ) : null}
                  </TableCell>
                  <TableCell
                    className="max-w-md truncate font-mono text-xs text-muted-foreground"
                    title={JSON.stringify(entry.details, null, 2)}
                  >
                    {JSON.stringify(entry.details)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
