/**
 * A Google or GitHub sign-in in a popup ends on /login/popup, which passes the result to
 * the sign-in page over this channel. It works even when the provider's pages cut the
 * popup's link to its opener, and only pages of this site can use it.
 */
export const POPUP_CHANNEL = "realm-sign-in";

/** What realm-api hands over: a one-time ticket, or a step or error to show. */
export type PopupResult = {
  authRequestId: string;
  ticket?: string;
  error?: string;
};

export type PopupMessage =
  | ({ type: "result" } & PopupResult)
  | { type: "received"; authRequestId: string };

export function parsePopupResult(fragment: string): PopupResult | null {
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  const authRequestId = params.get("authRequestID");
  if (!authRequestId) return null;
  return {
    authRequestId,
    ticket: params.get("ticket") ?? undefined,
    error: params.get("error") ?? undefined,
  };
}

/** Where a sign-in goes next. realm-api accepts the ticket only from the browser that began it. */
export function nextStepUrl(
  { authRequestId, ticket, error }: PopupResult,
  completionUrl: string,
): string {
  const params = new URLSearchParams({ authRequestID: authRequestId });
  if (ticket) {
    params.set("ticket", ticket);
    return `${completionUrl}?${params}`;
  }
  if (error) params.set("error", error);
  return `/login?${params}`;
}

/** Opens a centred popup; false when the browser blocked it. */
export function openPopup(url: string): boolean {
  const width = 520;
  const height = 680;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  const popup = window.open(
    url,
    "realm-sign-in",
    `popup,width=${width},height=${height},left=${left},top=${top}`,
  );
  popup?.focus();
  return popup !== null;
}
