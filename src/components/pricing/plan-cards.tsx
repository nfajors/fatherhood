import { SubscribeButton } from "@/components/subscribe-button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { PlanId } from "@/lib/config";
import { formatPrice, priceFor, type Region } from "@/lib/regions";

/** The annual price spread over 52 weeks, in minor units. */
export function weeklyCost(annualMinor: number): number {
  return Math.round(annualMinor / 52);
}

/**
 * The two plans, each with its button. `autoStart` continues straight to
 * checkout for that plan (someone who chose it, then had to sign up first).
 */
export function PlanCards({ region, autoStart }: { region: Region; autoStart?: PlanId }) {
  const price = (plan: PlanId) => formatPrice(priceFor(plan, region.currency), region.currency, region.locale);
  const weekly = formatPrice(weeklyCost(priceFor("annual", region.currency)), region.currency, region.locale);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="border-2 border-gold-500">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">Best value</p>
        <CardTitle className="mt-2">Annual</CardTitle>
        <p className="mt-4 font-serif text-5xl text-navy-900">
          {weekly}
          <span className="font-sans text-lg text-muted"> a week</span>
        </p>
        <CardDescription>billed as {price("annual")} a year</CardDescription>
        <SubscribeButton plan="annual" size="lg" className="mt-6 w-full" autoStart={autoStart === "annual"}>
          Join annually
        </SubscribeButton>
      </Card>
      <Card>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">Flexible</p>
        <CardTitle className="mt-2">Monthly</CardTitle>
        <p className="mt-4 font-serif text-5xl text-navy-900">
          {price("monthly")}
          <span className="font-sans text-lg text-muted"> a month</span>
        </p>
        <CardDescription>billed monthly, cancel any time</CardDescription>
        <SubscribeButton plan="monthly" size="lg" variant="secondary" className="mt-6 w-full" autoStart={autoStart === "monthly"}>
          Join monthly
        </SubscribeButton>
      </Card>
    </div>
  );
}
