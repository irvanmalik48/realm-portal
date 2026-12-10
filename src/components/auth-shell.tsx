import {
  Command,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Newspaper,
  ShieldCheck,
} from "lucide-react";

const apps = [
  {
    name: "Realm",
    detail: "Read, comment and react on the blog",
    Icon: Newspaper,
  },
  {
    name: "Realm HQ",
    detail: "Run the platform, for staff",
    Icon: LayoutDashboard,
  },
] as const;

const promises = [
  { text: "Two-factor sign-in on every app", Icon: ShieldCheck },
  { text: "Sign out once, signed out everywhere", Icon: LogOut },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 ring-1 ring-white/10">
        <KeyRound className="size-5" aria-hidden />
      </div>
      <div className="leading-tight">
        <p className="font-semibold tracking-tight">Realm Accounts</p>
        <p className="text-xs text-muted-foreground">accounts.irvanma.eu.org</p>
      </div>
    </div>
  );
}

/** The frame around the sign-in and signed-out pages: a brand panel and the form. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      {/* Ambient glow and dot grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-radial-[at_top_left] from-primary/15 via-transparent to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]"
      />

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_minmax(0,24rem)] lg:gap-16 lg:px-8">
        <section className="flex flex-col gap-8">
          <Brand />
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              One account for every Realm app.
            </h1>
            <p className="max-w-md text-sm text-muted-foreground text-pretty">
              Sign in here once and you&apos;re signed in across Realm. Your
              password, linked Google or GitHub, and two-factor codes all live
              in one place.
            </p>
          </div>

          <ul className="hidden max-w-md flex-col gap-2 sm:flex">
            {apps.map(({ name, detail, Icon }) => (
              <li
                key={name}
                className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/40 px-3 py-2.5 backdrop-blur-sm"
              >
                <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{name}</span>
                  <span className="text-xs text-muted-foreground">
                    {detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <ul className="hidden flex-col gap-2 text-xs text-muted-foreground lg:flex">
            {promises.map(({ text, Icon }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="size-3.5" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="w-full max-w-sm justify-self-center lg:justify-self-end">
          {children}
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 pb-6 text-xs text-muted-foreground lg:px-8">
        <span className="flex items-center gap-1.5">
          <Command className="size-3.5" aria-hidden />© {year} Irvan Malik
          Azantha
        </span>
        <nav className="flex gap-4">
          <a href="https://irvanma.eu.org" className="hover:text-foreground">
            irvanma.eu.org
          </a>
          <a
            href="https://irvanma.eu.org/privacy"
            className="hover:text-foreground"
          >
            Privacy
          </a>
          <a
            href="https://irvanma.eu.org/terms"
            className="hover:text-foreground"
          >
            Terms
          </a>
        </nav>
      </footer>
    </div>
  );
}
