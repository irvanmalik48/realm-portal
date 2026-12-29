import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LoadError, Page } from "@/components/page";
import { type AuditEntry, adminApi } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Audit log" };

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Groups entries, already newest first, by their UTC day. */
function byDay(entries: AuditEntry[]) {
  const days = new Map<string, AuditEntry[]>();
  for (const entry of entries) {
    const day = new Date(entry.created_at).toISOString().slice(0, 10);
    const list = days.get(day);
    if (list) list.push(entry);
    else days.set(day, [entry]);
  }
  return [...days];
}

function Entry({ entry }: { entry: AuditEntry }) {
  return (
    <li>
      <details className="group">
        <summary className="grid cursor-pointer list-none grid-cols-[3.5rem_minmax(0,1fr)_1rem] items-center gap-x-3 rounded-md py-3 text-sm outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 sm:grid-cols-[3.5rem_10rem_minmax(0,1fr)_1rem] sm:px-2 [&::-webkit-details-marker]:hidden">
          <time
            dateTime={entry.created_at}
            className="text-muted-foreground tabular-nums"
          >
            {new Date(entry.created_at).toISOString().slice(11, 16)}
          </time>
          <span className="truncate font-medium">
            {entry.actor_name ? `@${entry.actor_name}` : "Unknown"}
          </span>
          <span className="col-start-2 row-start-2 truncate font-mono text-xs text-muted-foreground sm:col-start-3 sm:row-start-1">
            {entry.action}
          </span>
          <ChevronRight
            className="col-start-3 row-start-1 size-4 text-muted-foreground transition-transform group-open:rotate-90 sm:col-start-4"
            aria-hidden
          />
        </summary>
        <div className="flex flex-col items-start gap-3 pt-1 pb-5 sm:pr-8 sm:pl-[4.75rem]">
          <pre className="w-full overflow-x-auto rounded-md bg-muted/60 p-3 font-mono text-xs leading-relaxed">
            {JSON.stringify(entry.details, null, 2)}
          </pre>
          {entry.target_type === "user" ? (
            <Link
              href={`/admin/users/${entry.target_id}`}
              transitionTypes={["nav-back"]}
              className="text-sm underline underline-offset-4 hover:text-muted-foreground"
            >
              Open this user
            </Link>
          ) : null}
        </div>
      </details>
    </li>
  );
}

export default async function AuditPage() {
  const result = await adminApi<{ entries: AuditEntry[] }>("/audit?limit=200");

  return (
    <Page
      title="Audit log"
      description="Every change to roles, assignments and overrides, newest first. Times are in UTC. Open an entry to see what changed."
    >
      {!result.ok ? <LoadError>{result.error}</LoadError> : null}
      {result.ok && result.data.entries.length === 0 ? (
        <p className="border-t py-10 text-sm text-muted-foreground">
          No changes yet. They show up here as soon as someone edits a role or a
          user's access.
        </p>
      ) : null}
      {(result.ok ? byDay(result.data.entries) : []).map(([day, entries]) => (
        <section
          key={day}
          className="grid gap-x-12 gap-y-2 border-t py-6 lg:grid-cols-[15rem_minmax(0,1fr)]"
        >
          <h2 className="self-start py-3 text-sm font-semibold lg:sticky lg:top-20">
            {dayFormat.format(new Date(day))}
          </h2>
          <ul className="min-w-0 divide-y divide-border/60">
            {entries.map((entry) => (
              <Entry key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </Page>
  );
}
