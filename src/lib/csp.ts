/**
 * The page's Content-Security-Policy. Scripts run only with the request's nonce, so markup
 * that slips into a page cannot run code. Inline styles stay allowed: React writes style
 * attributes, which nonces do not cover.
 */
export function contentSecurityPolicy(
  nonce: string,
  { api, development }: { api: string; development: boolean },
): string {
  return [
    "default-src 'self'",
    // React rebuilds server error stacks with eval in development only
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Profile pictures may come from any https host
    `img-src 'self' blob: data: https: ${api}`,
    "font-src 'self' data:",
    // The portal only talks to realm-api from its server
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    // Browsers check redirects after a form too: signing out goes through realm-api, and
    // connecting a provider before the page is interactive goes on to that provider
    `form-action 'self' ${api} https://accounts.google.com https://github.com`,
    "frame-ancestors 'none'",
  ].join("; ");
}
