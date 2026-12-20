import type { Metadata } from "next";
import Link from "next/link";
import { Email, LegalPage } from "@/components/legal/legal-page";
import { COMMUNITY_MAX_DURATION_SECONDS, SITE } from "@/lib/config";
import { LEGAL, legalFact } from "@/lib/legal";
import { REVENUE_POLICY as P } from "@/lib/revenue/policy";

export const metadata: Metadata = { title: "Fellow Agreement" };

export default function FellowAgreementPage() {
  const operator = legalFact(LEGAL.entityName);
  const pool = P.poolShareBps / 100;
  return (
    <LegalPage
      title="Fellow Agreement"
      intro={
        <p>
          Fellows are fathers who share videos on Community Voices. This agreement, between you and {operator}, covers the videos you upload
          and your share of the creator pool. It adds to our <Link href="/terms">Terms of Service</Link>, which also apply. You accept it
          when you apply to be a Fellow and each time you upload.
        </p>
      }
    >
      <h2>1. Your videos stay yours</h2>
      <p>
        You keep the copyright and ownership of every video you upload. You give us a worldwide, non-exclusive, royalty-free license (your
        pool share, below, is your payment) to:
      </p>
      <ul>
        <li>host, stream and let members download your videos in our apps, on {SITE.name};</li>
        <li>add our standard branding (watermark, and intro and outro if we use them), and create captions, transcripts and summaries;</li>
        <li>review, classify and recommend your videos, including with AI;</li>
        <li>
          use short clips, stills, your name and your likeness to promote your videos and {SITE.name}, on our site, emails and social media
          accounts, always credited to you.
        </li>
      </ul>
      <p>
        You can remove a video from {SITE.name} at any time from your Studio or by emailing us. We then stop showing it within 7 days and stop
        any new promotion with it. Promotional posts already published may stay up, and members&apos; offline copies expire on their own. The
        license ends for each video when it is removed, except for those uses.
      </p>

      <h2>2. Your promises about what you upload</h2>
      <ul>
        <li>You made the video, or you have every right needed to share it on these terms, including for any music, images or clips in it.</li>
        <li>
          Everyone who can be recognized in it agreed to be in it. For any child who appears, you are his or her parent or guardian, or have
          that parent&apos;s or guardian&apos;s permission, and the video does not give the child&apos;s full name, school, address or other
          details that could identify or locate the child.
        </li>
        <li>It follows our community rules, and is honest: no made-up stories presented as real, and no paid promotion without saying so.</li>
        <li>
          It doesn&apos;t present medical, legal, financial or mental health advice as professional advice. If you speak from professional
          expertise, say so and add that viewers should seek advice for their own situation.
        </li>
        <li>It is no longer than {COMMUNITY_MAX_DURATION_SECONDS / 60} minutes and does not add its own intro, outro or logo.</li>
      </ul>

      <h2>3. Review</h2>
      <p>
        Every video is reviewed before it is published, with AI help and a person&apos;s decision. We aim to decide within 48 hours. We may
        approve, ask for changes, or decline any video, and may later unpublish one that breaks these rules or draws valid complaints. We
        don&apos;t have to publish any particular video.
      </p>

      <h2>4. The creator pool</h2>
      <p>
        Each month, {pool}% of the membership and organization revenue we received that month funds a pool for Fellows (and course creators).
      </p>
      <ul>
        <li>
          <strong>Who shares:</strong> Fellows who published at least {P.minVideosPerQuarter} approved video in the current calendar quarter
          and have a video with at least {P.minViewsPerVideo} counted views in the month. A view counts after {P.minWatchSecondsPerView}{" "}
          seconds of watching; your own views don&apos;t count.
        </li>
        <li>
          <strong>How it&apos;s split:</strong> by a score of up to 100, half for videos posted in the quarter ({P.pointsPerVideo} points
          each, up to {P.maxComponentScore / P.pointsPerVideo} videos) and half for counted views in the month (1 point per{" "}
          {P.viewsPerPoint} views, up to {P.maxComponentScore * P.viewsPerPoint} views, from videos with {P.minViewsPerVideo} or more views).
          Each Fellow receives the pool times his score divided by the total of all scores.
        </li>
        <li>
          <strong>When you&apos;re paid:</strong> we settle each month early in the next. Balances of ${P.minPayoutCents / 100} or more are
          paid; smaller balances carry over until they reach ${P.minPayoutCents / 100}.
        </li>
        <li>
          <strong>How:</strong> through Stripe, to the bank account you add in your Studio&apos;s Earnings page. Stripe will ask for your
          identity and tax details; payouts start once Stripe has verified them. Payouts are currently available to Fellows in the United States.
        </li>
        <li>
          <strong>Adjustments:</strong> if a member is refunded or views turn out not to be genuine (for example, automated or repeated plays
          to inflate counts), we may correct a settlement. Inflating views on purpose ends your Fellowship and forfeits unpaid shares.
        </li>
        <li>
          <strong>Changes:</strong> we review the pool and the score each quarter. We will email you at least 30 days before any change to
          how the pool is funded or split; shares already settled are never reduced by a change.
        </li>
      </ul>
      <p>Your Studio shows your views, score and estimated and settled earnings.</p>

      <h2>5. Taxes and your status</h2>
      <p>
        You are an independent creator, not our employee, agent or partner. You are responsible for your own taxes on what you earn. Stripe
        collects tax forms and issues 1099s where the law requires.
      </p>

      <h2>6. Ending your Fellowship</h2>
      <p>
        You can stop being a Fellow at any time by emailing us; your videos stay up unless you remove them. We can end a Fellowship for a
        serious or repeated breach of this agreement or our rules. Either way, settled shares you have earned are paid to you, unless they were
        forfeited for inflating views.
      </p>

      <h2>7. Responsibility for your videos</h2>
      <p>
        If someone brings a claim against us because a video you uploaded broke your promises in section 2, you agree to cover our reasonable
        costs of dealing with it. The disclaimers, limits of liability and dispute terms in our Terms of Service apply to this agreement too.
      </p>

      <h2>8. Changes and contact</h2>
      <p>
        We may update this agreement; we will email Fellows at least 30 days before a significant change takes effect. Questions:{" "}
        <Email address={LEGAL.supportEmail} />.
      </p>
    </LegalPage>
  );
}
