# Realm Accounts (realm-portal)

The sign-in site for every Realm app, and the console for who can do what. realm-api is
the OpenID Connect provider; this portal renders its sign-in screens, lets people manage
their account, and lets administrators manage CASL roles and permissions.

## How sign-in works

1. An app (HQ, the blog, ...) sends the browser to realm-api's `/oauth2/authorize`.
2. Without a usable SSO session, realm-api redirects to `/login?authRequestID=...` here.
3. The visitor signs in with a password, or with Google or GitHub when realm-api has
   their credentials configured:
   - Password: the form posts to server actions, which call realm-api's login API with
     this portal's client credentials.
   - Google/GitHub: the button goes to realm-api's existing OAuth start
     (`/v1/auth/{google,github}?oidc=...`), whose callback finishes the same request.
     On a computer it runs in a popup that ends on `/login/popup`, which passes the
     result to the sign-in page and closes. Phones and blocked popups use the same window.
4. Accounts with 2FA are asked for their code (or a recovery code) next, whichever first
   factor they used.
5. realm-api returns a one-time completion URL; the browser follows it, realm-api opens
   the SSO session and returns an authorization code to the app.

The portal's own pages (`/account`, `/admin`) use the same flow through `/auth/sign-in`
and `/auth/callback`: authorization code with PKCE, tokens kept in an encrypted HttpOnly
cookie, refreshed by `src/proxy.ts`, and ended with `/auth/sign-out`, which signs the
browser out of every Realm app.

People without an account create one on `/register`, linked from the sign-in page, and
continue to the app they came from.

## Your account (`/account`)

The only place where people change their name, username, picture, password, two-factor
authentication and connected Google or GitHub accounts, or delete their account. Other apps link here. Server
actions call realm-api's `/v1/auth` API with the signed-in user's access token. Connecting
a provider uses a short-lived ticket, and realm-api returns the browser here afterwards.

## Access control (`/admin`)

Visible to anyone whose rules grant something on `portal:Role`, `portal:User` or
`portal:AuditLog`; superadmins see everything.

- **Roles**: CASL rule sets, realm-wide or for one app, with a JSON rule editor.
- **Users**: each user's roles (optionally scoped and expiring), per-user allow/deny
  overrides, and a "can this user do it?" checker that shows the deciding rule.
- **Audit log**: every change, newest first.

Every action calls realm-api's `/v1/authz` API with the signed-in user's access token,
and realm-api checks it against that user's own rules, so admin rights can be delegated
narrowly. Guardrails always apply: nobody can change their own access, and only
superadmins grant superadmin.

## Permissions (CASL)

`src/lib/authz/rules.ts` builds a CASL ability from the raw rules realm-api compiles. It
only decides what the UI shows; realm-api enforces every rule itself. Validation accepts
exactly the operators realm-api supports.

`src/lib/authz/conformance/*.json` are copies of
`realm-api/internal/authz/testdata/conformance`, which is the source of truth. Both
repositories run these fixtures, so copy them again whenever they change there.

## Limits and headers

realm-api enforces the limits that count. The portal adds its own in front of them, kept in
the memory of each server instance (`src/lib/limits.ts`):

| What                                           | Limit             | Counted per |
| ---------------------------------------------- | ----------------- | ----------- |
| Sign-in attempts, passwords and codes together | 20 per minute     | address     |
| New accounts                                   | 10 per 10 minutes | address     |
| Opening the sign-in or sign-up page            | 60 per minute     | address     |
| Password, 2FA and account deletion changes     | 10 per 10 minutes | user        |
| Every other call to realm-api, page loads too  | 300 per minute    | user        |

Addresses come from the headers Vercel writes, so limits per address apply only there.
IPv6 addresses count per /64 network. Sign-in and sign-up requests pass the address on to
realm-api in `X-Realm-Client-IP`, so that its limits count visitors and not this server.

Some account changes need a recent sign-in. realm-api then answers with the code
`reauth_required`, and the page offers to sign in again (`/auth/sign-in?again=<section>`,
which sends `prompt=login`). The change is not repeated on its own.

`src/proxy.ts` gives every page its own Content-Security-Policy, whose nonce lets only the
page's own scripts run. Pages are therefore always rendered per request. The other security
headers are in `next.config.ts`.

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in PORTAL_CLIENT_SECRET and SESSION_SECRET
pnpm dev                     # http://localhost:3002
```

Register the portal in realm-api first (the id must match realm-api's `PORTAL_CLIENT_ID`):

```bash
go run ./cmd/token oidc-client-create -id realm-portal -name "Realm Accounts" \
  -redirect http://localhost:3002/auth/callback \
  -post-logout-redirect http://localhost:3002/signed-out -first-party -dev
```

realm-api must run with `OIDC_ISSUER`, `OIDC_SECRET` and `PORTAL_URL` set.

## Environment variables

| Variable               | Description                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `OIDC_ISSUER`          | realm-api base URL, which is also the OIDC issuer (for example `https://api.irvanma.eu.org`) |
| `PORTAL_CLIENT_ID`     | This portal's OIDC client id (default `realm-portal`)                                        |
| `PORTAL_CLIENT_SECRET` | Secret printed by `oidc-client-create` for that client                                       |
| `SESSION_SECRET`       | 64 hex characters (`openssl rand -hex 32`) that encrypt the session cookie                   |
| `NEXT_PUBLIC_APP_URL`  | Public URL of the portal (for example `https://accounts.irvanma.eu.org`)                     |

## Deploying to Vercel

Import the repository with the Next.js preset (pnpm and the `sin1` region come from the
repository), set the variables above for Production, and add the domain
`accounts.irvanma.eu.org`. In production, register the client from the API server with
`docker compose exec api /app/token oidc-client-create ...` and the `https://` URLs.

## Checks

```bash
pnpm test         # Vitest, including the CASL conformance fixtures
pnpm lint         # Biome
pnpm lint:eslint
pnpm knip
pnpm build
```
