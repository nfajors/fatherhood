import type { Metadata } from "next";
import Link from "next/link";
import { Email, LegalPage } from "@/components/legal/legal-page";
import { MONEY_BACK_GUARANTEE_DAYS, PLANS, SITE } from "@/lib/config";
import { LEGAL, legalFact } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service" };

const usd = (cents: number) => `$${(cents / 100).toFixed(0)}`;

export default function TermsPage() {
  const operator = legalFact(LEGAL.entityName);
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These terms are the agreement between you and {operator} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), which runs {SITE.name}. They
          cover the website at {SITE.domain}, our iOS and Android apps, and everything you do on them. Please read them; by creating an
          account or buying a membership you agree to them.
        </p>
      }
    >
      <h2>1. Who can use {SITE.name}</h2>
      <p>
        You must be at least 18 years old to create an account. {SITE.name} is made for adults: fathers and men who are thinking about
        becoming one. Children may not have accounts, and you may not share yours with anyone.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>Give us accurate information, keep your password safe, and tell us right away if you think someone else has used your account.</li>
        <li>You are responsible for what happens under your account.</li>
        <li>
          You can download your data or delete your account at any time from your <Link href="/account">account page</Link>.
        </li>
      </ul>

      <h2>3. Membership and billing</h2>
      <ul>
        <li>
          Community Voices videos are free to watch. A membership unlocks the Professional Academy, the AI coach, quizzes and certificates,
          and posting in Discussions.
        </li>
        <li>
          Memberships are {usd(PLANS.monthly.amountCents)} a month or {usd(PLANS.annual.amountCents)} a year in the United States. In other
          countries you pay the price shown for your country, in your currency. Sales tax, VAT or GST is added where the law requires it.
        </li>
        <li>
          <strong>Your membership renews automatically</strong> at the end of each month or year, and we charge the payment method on file,
          until you cancel. Payments are handled by Stripe; we never see or store your full card number.
        </li>
        <li>
          You can cancel at any time from your account page. You keep access until the end of the period you have paid for, and you will not
          be charged again.
        </li>
        <li>
          If we change the price, we will email you at least 30 days before it applies to you, and the new price starts at your next renewal.
          You can cancel before then.
        </li>
        <li>
          New memberships come with a {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee. See{" "}
          <Link href="/refunds">Refunds and cancellation</Link> for how refunds work.
        </li>
      </ul>

      <h2>4. Gift memberships</h2>
      <p>
        A gift membership gives the person who redeems it a membership for the period bought (one month or one year). Gift codes do not expire,
        cannot be exchanged for cash, and are not refundable once redeemed. If someone who already pays for a membership redeems a gift, the
        gift is applied as credit to his billing. Keep your code private: anyone who has it can redeem it.
      </p>

      <h2>5. Organization seats</h2>
      <p>
        If an organization (an employer, a program, a school) gives you a seat, your access lasts as long as the organization&apos;s contract
        and your place in it. When you join, you choose whether the organization may see your name and progress, and you can change that on
        your account page. Organizations never see your coach conversations. Your account stays yours if you leave the organization.
      </p>

      <h2>6. Using our courses and videos</h2>
      <p>
        Our courses, videos, workbooks and other materials belong to us or to the people who made them. While your membership is active, we
        give you a personal, non-transferable right to watch and use them for your own learning. You may not copy, record, re-upload, sell,
        share your login for, or publicly show them, or try to get around the protections on our videos. Lessons downloaded in our app play
        offline for a limited time and only in the app.
      </p>

      <h2>7. What you post</h2>
      <p>
        You can post ratings, reviews, comments and Discussions posts. You keep ownership of what you post. You give us a worldwide,
        non-exclusive, royalty-free license to host, show, and distribute it on {SITE.name} and in promoting {SITE.name}, for as long as it is on
        the site and for a reasonable time afterward to remove it from backups. Fellows who upload videos agree to the separate{" "}
        <Link href="/fellows/agreement">Fellow Agreement</Link>.
      </p>

      <h2>8. Community rules</h2>
      <p>{SITE.name} works because fathers can be honest here. When you post, please:</p>
      <ul>
        <li>Be constructive and respectful, including toward mothers and co-parents.</li>
        <li>Don&apos;t harass, threaten, or demean anyone, and no hate speech.</li>
        <li>No sexual content, and nothing that endangers a child.</li>
        <li>Never post a child&apos;s identifying details, or anyone&apos;s personal information.</li>
        <li>No spam, advertising, or links to sell things.</li>
        <li>Nothing illegal, and no help doing something dangerous or illegal.</li>
        <li>Keep politics out unless it is directly about fatherhood and the evidence.</li>
        <li>Don&apos;t present medical, legal, or financial advice as professional advice.</li>
      </ul>
      <p>
        We review posts and uploads with the help of AI, and people make the final decisions. We may hold, hide or remove anything that breaks
        these rules, and suspend or close accounts that break them repeatedly or seriously. Use the report buttons to tell us about a problem.
      </p>

      <h2>9. The AI coach and other AI features</h2>
      <p>
        The coach and other AI features use artificial intelligence to suggest lessons and talk through parenting questions. AI can be wrong.
        <strong> The coach is not a therapist, doctor, or lawyer</strong>, and nothing it says is professional advice. Use your own judgment,
        and talk to a qualified professional about medical, mental health, legal or financial matters.{" "}
        <strong>If you or anyone else is in danger, call 911 (or your local emergency number), or call or text 988</strong> in the United
        States to reach the Suicide and Crisis Lifeline.
      </p>

      <h2>10. Educational content is not professional advice</h2>
      <p>
        Our courses share research, experience, and perspective to help you be a better father. They are general education, not advice for
        your situation, and do not create a professional relationship of any kind.
      </p>

      <h2>11. Copyright complaints</h2>
      <p>
        If you believe something on {SITE.name} infringes your copyright, email <Email address={LEGAL.copyrightEmail} /> with: your contact
        details; the work you own; a link to the material; a statement that you believe in good faith the use is not authorized; and a statement,
        under penalty of perjury, that your notice is accurate and that you are the owner or authorized to act for the owner, with your physical
        or electronic signature. We remove infringing material and close the accounts of repeat infringers. Notices may also be mailed to{" "}
        {legalFact(LEGAL.noticeAddress)}.
      </p>

      <h2>12. Ending your use</h2>
      <p>
        You can stop using {SITE.name} and delete your account at any time. We may suspend or close your account if you break these terms,
        misuse the service, or if the law requires it. If we close your account without a good reason under these terms, we will refund the
        unused part of any membership you have paid for.
      </p>

      <h2>13. Disclaimers</h2>
      <p>
        We work hard to keep {SITE.name} running well, but we provide it &ldquo;as is&rdquo; and &ldquo;as available.&rdquo; To the extent the
        law allows, we make no warranties beyond those stated in these terms, including any implied warranties of merchantability, fitness for
        a particular purpose, or non-infringement. Courses and videos may change, and some may be retired.
      </p>

      <h2>14. Limits on our liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect, incidental, special, consequential or punitive damages, or for lost
        profits or data, and our total liability for any claim about {SITE.name} is limited to the greater of the amount you paid us in the 12
        months before the claim, or $100. Some places do not allow these limits, so they may not apply to you; nothing in these terms limits
        rights you have under consumer law that cannot be waived.
      </p>

      <h2>15. If you cause a claim</h2>
      <p>
        If someone brings a claim against us because of what you posted or uploaded, or because you broke these terms or the law, you agree to
        cover our reasonable costs of dealing with it, including legal fees.
      </p>

      <h2>16. Disputes</h2>
      <p>
        If something goes wrong, please email <Email address={LEGAL.supportEmail} /> first; most problems are solved that way. These terms are
        governed by the laws of the State of {legalFact(LEGAL.governingState)}, and disputes that we cannot resolve informally will be heard
        in the state or federal courts located there, except that either of us may bring a claim in small claims court. If you live outside the
        United States, you also keep the protection of the mandatory consumer laws of the country where you live.
      </p>

      <h2>17. Changes to these terms</h2>
      <p>
        We may update these terms. If a change is significant, we will email members and show a notice on the site at least 14 days before it
        takes effect. If you keep using {SITE.name} after that, the new terms apply; if you don&apos;t agree, you can cancel and delete your
        account.
      </p>

      <h2>18. Everything else</h2>
      <p>
        These terms, together with our <Link href="/privacy">Privacy Policy</Link>, the{" "}
        <Link href="/refunds">Refunds and cancellation</Link> policy and, for Fellows, the <Link href="/fellows/agreement">Fellow Agreement</Link>,
        are the whole agreement between us. If a part is found unenforceable, the rest still applies. If we don&apos;t enforce a part right
        away, we can still enforce it later. You may not transfer these terms; we may transfer them if {SITE.name} is sold or reorganized.
      </p>

      <h2>19. Contact</h2>
      <p>
        {operator}, {legalFact(LEGAL.noticeAddress)}. Email <Email address={LEGAL.supportEmail} />.
      </p>
    </LegalPage>
  );
}
