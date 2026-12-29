import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "@/lib/utils";

/**
 * The frame of every signed-in page. Each page renders its own, so every route change
 * swaps one <ViewTransition> for another and animates; in a layout or a shared template
 * it would stay mounted between nested routes, which then would not transition. It must
 * stay the outermost element, because React skips transitions below a new DOM node.
 */
export function Page({
  title,
  description,
  back,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-in",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-out",
      }}
      default="none"
    >
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-8 pb-20 sm:pt-12 lg:px-8">
        {back ? (
          <Link
            href={back.href}
            transitionTypes={["nav-back"]}
            className="-ml-2 mb-5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        <header className="mb-10 flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <div className="max-w-[65ch] text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
              {description}
            </div>
          ) : null}
        </header>
        {children}
      </main>
    </ViewTransition>
  );
}

/** A titled part of a page: what it is on the left, the content on the right. */
export function Section({
  id,
  title,
  description,
  className,
  children,
}: {
  id?: string;
  title: string;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "grid scroll-mt-24 gap-x-12 gap-y-6 border-t py-10 lg:grid-cols-[15rem_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="max-w-[60ch] text-sm leading-relaxed text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function LoadError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}
