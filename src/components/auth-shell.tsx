import { KeyRound } from "lucide-react";
import { Key } from "@/components/key-cut";

const links = [
  { href: "https://irvanma.eu.org", label: "irvanma.eu.org" },
  { href: "https://irvanma.eu.org/privacy", label: "Privacy" },
  { href: "https://irvanma.eu.org/terms", label: "Terms" },
] as const;

/** The frame around the sign-in and signed-out pages: the key on one side, the form on the other. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] lg:grid-cols-2 lg:grid-rows-[1fr_auto]">
      <section className="flex flex-col justify-between gap-12 overflow-hidden px-5 pt-6 lg:row-span-2 lg:border-r lg:bg-card/50 lg:p-10">
        <div className="flex items-center gap-2.5 font-semibold tracking-tight">
          <KeyRound className="size-5 text-brass" aria-hidden />
          Realm Accounts
        </div>
        <Key
          seed="realm"
          outline
          className="hidden w-[118%] max-w-none lg:block"
        />
        <div className="hidden max-w-md flex-col gap-3 lg:flex">
          <p className="text-4xl font-semibold tracking-tight text-balance">
            One account for every Realm app.
          </p>
          <p className="leading-relaxed text-pretty text-muted-foreground">
            Sign in here once and you&apos;re signed in across Realm. Sign out
            once and you&apos;re signed out everywhere.
          </p>
        </div>
      </section>

      <main className="flex items-center justify-center px-5 py-12 lg:px-10">
        <div className="w-full max-w-sm">{children}</div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pb-6 text-xs text-muted-foreground lg:px-10 lg:pb-10">
        <span>© {year} Irvan Malik Azantha</span>
        <nav aria-label="Legal" className="flex gap-4">
          {links.map(({ href, label }) => (
            <a key={href} href={href} className="hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}

/** What a sign-in page says first, above its form. */
export function AuthHeading({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
        {children}
      </p>
    </div>
  );
}
