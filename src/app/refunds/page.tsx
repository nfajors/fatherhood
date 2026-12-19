import type { Metadata } from "next";
import Link from "next/link";
import { Email, LegalPage } from "@/components/legal/legal-page";
import { MONEY_BACK_GUARANTEE_DAYS, SITE } from "@/lib/config";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Refunds and cancellation" };

/** Withdrawal period UK and EU consumers have by law for online services. */
const UK_EU_DAYS = 14;

export default function RefundsPage() {
  const days = MONEY_BACK_GUARANTEE_DAYS;
  return (
    <LegalPage
      title="Refunds and cancellation"
      intro={<p>If {SITE.name} isn&apos;t right for you, you shouldn&apos;t have to pay for it. Here is how cancelling and refunds work.</p>}
    >
      <h2>Cancel any time</h2>
      <p>
        Cancel from your <Link href="/account">account page</Link> (&ldquo;Manage billing&rdquo;). You keep access until the end of the month
        or year you have paid for, and you won&apos;t be charged again. Cancelling on its own does not refund the current period.
      </p>

      <h2>The {days}-day money-back guarantee</h2>
      <ul>
        <li>
          <strong>New memberships:</strong> if you ask within {days} days of your first payment, we refund it in full. No questions, no forms.
        </li>
        <li>
          <strong>Annual renewals:</strong> if your yearly membership renews and you didn&apos;t mean to keep it, ask within {days} days of the
          renewal and we refund it in full.
        </li>
        <li>Monthly renewals are not refunded, but you can cancel before the next one.</li>
        <li>A refund ends your membership straight away. Your account, progress and certificates stay.</li>
      </ul>

      <h2>If you live in the UK or the European Union</h2>
      <p>
        You can cancel a new membership within {UK_EU_DAYS} days of buying it and get a full refund, even if you have started watching.
      </p>

      <h2>Gift memberships</h2>
      <p>
        A gift that hasn&apos;t been redeemed yet can be refunded to the buyer within {days} days of purchase ({UK_EU_DAYS} days in the UK and
        EU). Once the recipient redeems it, it can&apos;t be refunded.
      </p>

      <h2>Organization seats</h2>
      <p>Seats bought by an organization are refunded only as its contract with us says.</p>

      <h2>How to ask</h2>
      <p>
        Email <Email address={LEGAL.supportEmail} /> from the address on your account and say you&apos;d like a refund. We reply within two
        business days. Refunds go back to the card or account you paid with; your bank may take 5 to 10 business days to show it.
      </p>
      <p>
        If you think you were charged by mistake, please email us before disputing the charge with your bank; we can usually fix it the same
        day.
      </p>
    </LegalPage>
  );
}
