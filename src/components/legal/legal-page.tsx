import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

/** Shared layout for the legal pages: title, last-updated date, draft notice, and links to the others. */
export function LegalPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  const updated = new Date(`${LEGAL.lastUpdated}T12:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Legal</p>
      <h1 className="mt-2 text-4xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      {!LEGAL.reviewedOn && (
        <p role="note" className="mt-6 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Draft for legal review. This page is not yet final.
        </p>
      )}
      {intro && <div className="mt-6 text-lg text-muted">{intro}</div>}
      <div className="legal mt-8 space-y-4 leading-relaxed [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:font-semibold [&_li]:mt-1 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_a]:underline">
        {children}
      </div>
      <nav aria-label="Legal pages" className="mt-16 border-t border-navy-900/10 pt-6 text-sm">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {LEGAL_PAGES.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="underline-offset-2 hover:underline">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function Email({ address }: { address: string }) {
  return <a href={`mailto:${address}`}>{address}</a>;
}
