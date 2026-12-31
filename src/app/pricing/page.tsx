import type { Metadata } from "next";
import Link from "next/link";
import { PlanCards } from "@/components/pricing/plan-cards";
import { SubscribeButton } from "@/components/subscribe-button";
import { Button } from "@/components/ui/button";
import { MONEY_BACK_GUARANTEE_DAYS } from "@/lib/config";
import { currentRegion } from "@/lib/region-server";
import { formatPrice, priceFor, taxNote } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Membership and pricing",
  description: "One membership opens every course in the Professional Academy. Annual or monthly, cancel any time, with a money-back guarantee.",
};
export const dynamic = "force-dynamic";

const INCLUDED = [
  "Every Professional Academy course, including new monthly releases",
  "Workbooks, reflection exercises and key insight cards",
  "Progress tracking and resume on any device",
  "Rate, review and discuss every lesson",
];

const isPlan = (value: string | undefined): value is "monthly" | "annual" => value === "monthly" || value === "annual";

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ plan?: string; left?: string }> }) {
  const { plan, left } = await searchParams;
  const region = await currentRegion();
  const monthly = formatPrice(priceFor("monthly", region.currency), region.currency, region.locale);
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      {isPlan(left) && (
        <aside aria-label="Another way to start" className="mb-10 rounded-xl border border-gold-500/40 bg-gold-100 p-6">
          {left === "annual" ? (
            <>
              <h2 className="text-xl font-semibold">Not ready to commit to a year?</h2>
              <p className="mt-1 text-ink">
                Start monthly at {monthly} and cancel any time. The {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee still applies.
              </p>
              <div className="mt-4 flex flex-wrap items-start gap-3">
                <SubscribeButton plan="monthly">Start monthly</SubscribeButton>
                <Button asChild variant="outline">
                  <Link href="/academy">Watch a free lesson first</Link>
                </Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">Not ready yet? Start free.</h2>
              <p className="mt-1 text-ink">
                Community Voices and the free preview lessons are open to everyone, with no card needed. Membership will be here when you want
                it.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/academy">Watch a free lesson</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/community">Watch free stories</Link>
                </Button>
              </div>
            </>
          )}
        </aside>
      )}

      <h1 className="text-4xl font-semibold sm:text-5xl">One membership. Every course.</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Community Voices stay free for everyone. Membership unlocks the full Professional Academy.{" "}
        {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee.
      </p>

      <div className="mt-12">
        <PlanCards region={region} autoStart={isPlan(plan) ? plan : undefined} />
      </div>

      <p className="mt-4 text-sm text-muted">
        Prices in {region.currency.toUpperCase()} for {region.code === "XX" ? "your country" : region.name}. {taxNote(region)}. Not right? Choose your country at the
        bottom of the page.
      </p>
      <p className="mt-2 text-sm text-muted">
        Memberships renew automatically at the same price each month or year until you cancel, which you can do any time from your account.
        By joining you agree to our{" "}
        <Link href="/terms" className="underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/refunds" className="underline">
          refund policy
        </Link>
        .
      </p>

      <ul className="mt-12 grid gap-3 text-ink sm:grid-cols-2">
        {INCLUDED.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden className="text-gold-500">✓</span>
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-muted">
        Not sure where to begin?{" "}
        <Link href="/start" className="font-semibold text-navy-900 underline underline-offset-4">
          Answer three questions and get a starting plan
        </Link>
        .
      </p>
      <p className="mt-2 text-muted">
        Know a father who&apos;d love this?{" "}
        <Link href="/gift" className="font-semibold text-navy-900 underline underline-offset-4">
          Give a membership as a gift
        </Link>
        .
      </p>
    </div>
  );
}
