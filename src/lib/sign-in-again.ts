const sections = ["password", "two-factor", "connections", "delete"] as const;

/** The parts of the account page, by element id, that may ask for a new sign-in. */
export type AccountSection = (typeof sections)[number];

/** Starts a new sign-in even though the person is signed in already. */
export const signInAgainUrl = (section: AccountSection) =>
  `/auth/sign-in?again=${section}`;

/** Where to come back to. Only the sections above are known; others lead to the page. */
export const returnToSection = (section: string) =>
  sections.some((known) => known === section)
    ? `/account#${section}`
    : "/account";
