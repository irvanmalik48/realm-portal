# Realm Accounts (realm-portal)

The sign-in site for every Realm app. realm-api is the OpenID Connect provider; this
portal renders its sign-in screens and is itself an OIDC client for the account pages.

## How sign-in works

1. An app sends the browser to realm-api's `/oauth2/authorize`.
2. Without a usable SSO session, realm-api redirects to `/login?authRequestID=...` here.
3. The sign-in form posts to server actions, which call realm-api's login API with this
   portal's client credentials (password, then the 2FA code when the account has one).
4. realm-api returns a one-time completion URL; the browser follows it, realm-api opens the
   SSO session and returns an authorization code to the app.

The portal's own pages (`/account`) use the same flow through `/auth/sign-in` and
`/auth/callback`: authorization code with PKCE, tokens kept in an encrypted HttpOnly
cookie, refreshed by `src/proxy.ts`, and ended with `/auth/sign-out`.

## Permissions (CASL)

`src/lib/authz/rules.ts` builds a CASL ability from the raw rules realm-api compiles. It
only decides what the UI shows; realm-api enforces every rule itself. Validation accepts
exactly the operators realm-api supports.

`src/lib/authz/conformance/*.json` are copies of
`realm-api/internal/authz/testdata/conformance`, which is the source of truth. Both
repositories run these fixtures, so copy them again whenever they change there.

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

## Checks

```bash
pnpm test         # Vitest, including the CASL conformance fixtures
pnpm lint         # Biome
pnpm lint:eslint
pnpm knip
pnpm build
```
