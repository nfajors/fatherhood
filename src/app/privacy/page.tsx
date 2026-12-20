import type { Metadata } from "next";
import Link from "next/link";
import { Email, LegalPage } from "@/components/legal/legal-page";
import { SITE } from "@/lib/config";
import { LEGAL, legalFact } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

const PROVIDERS = [
  ["Railway", "Hosts our website, apps' server and database, in the United States."],
  ["Stripe", "Takes payments, calculates tax, sends invoices, and pays Fellows (including the identity checks payout law requires)."],
  ["Cloudflare", "Stores and streams videos, and stores downloadable lesson files."],
  ["Resend", "Sends our emails."],
  ["Anthropic", "Provides the AI behind the coach, learning paths, and our review of posts and uploads. Anthropic does not use this data to train its models."],
  ["Google", "Signs you in, only if you choose “Continue with Google.”"],
  ["Apple and Google Play", "Distribute our phone apps. We do not sell anything inside the apps."],
] as const;

export default function PrivacyPage() {
  const operator = legalFact(LEGAL.entityName);
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          Fathers tell us real things about their families here, so we collect only what we need to run {SITE.name}, we never sell it, and we
          do not show ads. This policy explains what we collect, why, who helps us, and the choices you have.
        </p>
      }
    >
      <h2>Who we are</h2>
      <p>
        {SITE.name} is run by {operator}, {legalFact(LEGAL.noticeAddress)}, which is responsible for your information (the &ldquo;data
        controller&rdquo;). Questions: <Email address={LEGAL.privacyEmail} />.
      </p>

      <h2>What we collect</h2>
      <h3>What you give us</h3>
      <ul>
        <li><strong>Account:</strong> your name, email address and password (stored only as a secure hash), or your Google sign-in.</li>
        <li><strong>Membership and gifts:</strong> your plan and billing history, and for gifts, the recipient&apos;s name, email and your message. Stripe holds your card details; we never see them.</li>
        <li><strong>What you post:</strong> ratings, reviews, comments, Discussions posts and replies, reactions, follows, and reports.</li>
        <li><strong>The coach:</strong> your stage of fatherhood, what you tell it about your children and goals, and your conversations.</li>
        <li><strong>Fellows:</strong> your application, the videos you upload and their details, and the payout account you set up with Stripe.</li>
        <li><strong>Organizations:</strong> if you join through one, which organization, and whether you share your progress with it.</li>
        <li><strong>Messages to us:</strong> anything you send when you email us.</li>
      </ul>
      <h3>What we record as you use {SITE.name}</h3>
      <ul>
        <li><strong>Learning:</strong> what you watch and for how long, where you stopped, lessons completed, quiz answers, and certificates.</li>
        <li><strong>Devices:</strong> your IP address and browser or device type when you sign in, to keep your account secure, and the country your connection comes from, to show local prices.</li>
        <li><strong>Downloads:</strong> which lessons you have downloaded in our app, so we can let them play offline.</li>
        <li><strong>Email:</strong> which of our emails we sent you and your email settings.</li>
      </ul>
      <p>We do not use advertising trackers, sell your information, or share it for targeted advertising.</p>

      <h2>Why we use it</h2>
      <ul>
        <li><strong>To provide {SITE.name}</strong>: your account, membership, courses, progress, certificates, downloads and the coach (necessary to perform our contract with you).</li>
        <li><strong>To take payments and keep records</strong> that tax and accounting law require (legal obligation).</li>
        <li><strong>To keep the community safe</strong>: we check posts and uploads, with AI help and human decisions, and act on reports (our legitimate interest, and yours, in a safe community).</li>
        <li><strong>To pay Fellows</strong> their share of the creator pool, based on views of their videos (contract).</li>
        <li><strong>To recommend lessons</strong> based on what you watch and rate (legitimate interest; the recommendations stay on the site).</li>
        <li><strong>To email you</strong> about your account and, unless you turn them off, helpful emails about your learning. Every non-essential email has a one-click unsubscribe (legitimate interest or consent, depending on where you live).</li>
        <li><strong>To improve {SITE.name}</strong> using totals such as how many members finished a course (legitimate interest).</li>
      </ul>

      <h2>Your coach conversations</h2>
      <p>
        Your conversations with the coach are private to you. Our team does not read them; we see only totals, such as how many messages
        members sent. To answer you, the text of your messages, your coach profile and your recent learning are sent to Anthropic, our AI
        provider, which processes them for us and does not use them to train its models. You can delete any conversation at any time, and
        deleting your account deletes them all. Organizations never see them.
      </p>

      <h2>What others can see</h2>
      <ul>
        <li>Reviews, comments and Discussions posts show your first name and last initial. Discussions are visible only to people who are signed in.</li>
        <li>Fellows&apos; names appear on their videos.</li>
        <li>A certificate&apos;s page, which you can share, shows your name and the course.</li>
        <li>If you joined through an organization and chose to share, its managers see your name and progress. If you keep it private, they see only totals that cannot single you out.</li>
      </ul>

      <h2>Who helps us</h2>
      <p>These companies process information on our behalf, under contracts that limit them to providing their service to us:</p>
      <ul>
        {PROVIDERS.map(([name, role]) => (
          <li key={name}>
            <strong>{name}:</strong> {role}
          </li>
        ))}
      </ul>
      <p>
        We may also disclose information when the law requires it, to protect someone&apos;s safety, or to a buyer if {SITE.name} is sold
        (who would be bound by this policy).
      </p>

      <h2>Where your information is kept</h2>
      <p>
        We and our providers store information in the United States. If you live in the UK, the European Union, Canada, Australia, New Zealand
        or elsewhere, your information is transferred to the United States, protected by our providers&apos; contractual commitments, such as
        the Standard Contractual Clauses and the UK Addendum where they apply.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account and everything linked to it are kept until you delete your account.</li>
        <li>Payment records are kept as long as tax and accounting law requires (usually seven years), without your name once your account is deleted.</li>
        <li>Sign-in records are deleted when the session ends. Database backups are kept for a limited time and then overwritten.</li>
      </ul>

      <h2>Your choices and rights</h2>
      <ul>
        <li>
          <strong>Download</strong> a copy of your information, or <strong>delete your account</strong>, from your{" "}
          <Link href="/account">account page</Link>. Deleting removes your progress, ratings, comments, posts and coach conversations.
          Fellows with videos or earnings should email us first, so we can pay what you are owed.
        </li>
        <li><strong>Change</strong> your email settings, coach profile and what you share with an organization on your account page.</li>
        <li>
          Depending on where you live (including under the UK and EU GDPR, Canadian, Australian and New Zealand privacy law, and US state laws
          such as California&apos;s), you may also have the right to correct your information, object to or restrict how we use it, and
          withdraw consent. Email <Email address={LEGAL.privacyEmail} />; we answer within 30 days and will not treat you differently for
          asking.
        </li>
        <li>
          You can complain to your local data protection authority (such as the ICO in the UK or the Data Protection Commission in Ireland),
          but we would be grateful for the chance to help first.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        We use only the cookies the site needs: one that keeps you signed in, and one that remembers the country you chose for prices. We do
        not use advertising or analytics cookies, so there is nothing to opt out of.
      </p>

      <h2>Children</h2>
      <p>
        {SITE.name} is for adults, and we do not knowingly collect information from anyone under 18. Please don&apos;t post a child&apos;s name,
        photo, school or other identifying details. If you believe a child has given us information, email us and we will delete it.
      </p>

      <h2>Security</h2>
      <p>
        We use encryption in transit, hashed passwords, short-lived signed links for paid videos, and limited staff access. No system is
        perfect; if a breach affects you, we will tell you and the authorities as the law requires.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy in a significant way, we will email members and post a notice on the site before the change takes effect.
      </p>

      <h2>Contact</h2>
      <p>
        {operator}, {legalFact(LEGAL.noticeAddress)}. Email <Email address={LEGAL.privacyEmail} />.
      </p>
    </LegalPage>
  );
}
