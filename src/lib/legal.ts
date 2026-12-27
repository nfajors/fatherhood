/**
 * Facts the legal pages (/terms, /privacy, /refunds, /fellows/agreement) depend on.
 *
 * The pages are drafts until a lawyer has reviewed them. While `reviewedOn` is null every legal page
 * shows a "draft" notice, and `npm run launch:check` fails. Fill in every null below, have the pages
 * reviewed, then set `reviewedOn` to the review date.
 */
export const LEGAL = {
  /** The registered company that runs the site, e.g. "Fatherhood School LLC". */
  entityName: null as string | null,
  /** Mailing address for legal notices (may be the same as EMAIL_POSTAL_ADDRESS). */
  noticeAddress: "115 Conley Road #1141, Columbia, MO 65201, USA" as string | null,
  /** US state whose law governs the Terms and whose courts hear disputes, e.g. "Delaware". */
  governingState: null as string | null,
  /** Where members write about anything: billing, refunds, accounts. */
  supportEmail: "hello@fatherhood.school",
  /** Where people write about their personal information. */
  privacyEmail: "privacy@fatherhood.school",
  /** Where rights holders send copyright notices. */
  copyrightEmail: "copyright@fatherhood.school",
  /** The date shown as "Last updated" on every legal page (YYYY-MM-DD). */
  lastUpdated: "2026-12-19",
  /** Set (YYYY-MM-DD) once a lawyer has reviewed the pages; removes the draft notice. */
  reviewedOn: null as string | null,
};

/** The LEGAL facts still missing before launch, by name. Used by launch:check. */
export function missingLegalFacts(legal: typeof LEGAL = LEGAL): string[] {
  const missing: string[] = [];
  if (!legal.entityName) missing.push("entityName");
  if (!legal.noticeAddress) missing.push("noticeAddress");
  if (!legal.governingState) missing.push("governingState");
  if (!legal.reviewedOn) missing.push("reviewedOn (lawyer review)");
  return missing;
}

/** A value from LEGAL for display, with a visible marker while it is still unknown. */
export function legalFact(value: string | null): string {
  return value ?? "[to be confirmed]";
}

export const LEGAL_PAGES = [
  { href: "/terms", title: "Terms of Service" },
  { href: "/privacy", title: "Privacy Policy" },
  { href: "/refunds", title: "Refunds and cancellation" },
  { href: "/fellows/agreement", title: "Fellow Agreement" },
] as const;
