import type { Metadata } from "next";
import Link from "next/link";
import { CourseCardView } from "@/components/catalog/cards";
import { PlanCards } from "@/components/pricing/plan-cards";
import { Button } from "@/components/ui/button";
import { COACH_STAGES } from "@/lib/coach/policy";
import { MONEY_BACK_GUARANTEE_DAYS } from "@/lib/config";
import { listPublishedCourses } from "@/lib/courses/catalog";
import { getDb } from "@/lib/db";
import { currentRegion } from "@/lib/region-server";
import { taxNote } from "@/lib/regions";
import { parseAnswers, pickCourses, START_FOCUSES, START_TIMES, weeksToFinish } from "@/lib/start";

export const metadata: Metadata = {
  title: "Find your starting point",
  description: "Answer three questions about where you are as a father and get a short plan of courses to start with.",
};
export const dynamic = "force-dynamic";

function Question({ name, legend, options }: { name: string; legend: string; options: [string, string][] }) {
  return (
    <fieldset>
      <legend className="text-xl font-semibold">{legend}</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map(([value, label]) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-navy-900/15 bg-white px-4 py-3 has-[:checked]:border-gold-500 has-[:checked]:bg-gold-100"
          >
            <input type="radio" name={name} value={value} required className="size-4 accent-navy-900" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default async function StartPage({ searchParams }: { searchParams: Promise<{ stage?: string; focus?: string; time?: string }> }) {
  const answers = parseAnswers(await searchParams);

  if (!answers) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-4xl font-semibold sm:text-5xl">Find your starting point</h1>
        <p className="mt-4 text-lg text-muted">Three questions, about a minute. We&apos;ll show you where to begin.</p>
        <form action="/start" method="get" className="mt-10 space-y-10">
          <Question name="stage" legend="Where are you as a father?" options={Object.entries(COACH_STAGES)} />
          <Question name="focus" legend="What do you most want to get better at?" options={Object.entries(START_FOCUSES).map(([value, f]) => [value, f.label])} />
          <Question name="time" legend="How much time can you give it?" options={Object.entries(START_TIMES).map(([value, t]) => [value, t.label])} />
          <Button type="submit" size="lg">
            Show my plan
          </Button>
        </form>
      </div>
    );
  }

  const [region, catalog] = await Promise.all([currentRegion(), listPublishedCourses(getDb(), null)]);
  const picked = pickCourses(
    catalog.filter((course) => course.lessonCount > 0),
    answers,
  );
  const pace = START_TIMES[answers.time].label.toLowerCase();
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Your starting plan</p>
      <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">Start here.</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        {COACH_STAGES[answers.stage]}, working on {START_FOCUSES[answers.focus].short}, at {pace}.{" "}
        <Link href="/start" className="underline underline-offset-4">
          Change my answers
        </Link>
      </p>

      {picked.length === 0 ? (
        <p className="mt-10 max-w-2xl text-ink">
          The first courses open with the launch of the book. Until then,{" "}
          <Link href="/community" className="font-semibold underline underline-offset-4">
            Community Voices
          </Link>{" "}
          has short, free videos from fathers at every stage.
        </p>
      ) : (
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {picked.map((course, index) => {
            const weeks = weeksToFinish(course.totalSeconds, answers.time);
            return (
              <li key={course.id} className="flex flex-col">
                <p className="mb-2 text-sm font-semibold text-navy-900">
                  {index === 0 ? "Begin with" : "Then"}
                  <span className="font-normal text-muted">
                    {" "}
                    · about {weeks} {weeks === 1 ? "week" : "weeks"} at your pace
                  </span>
                </p>
                <div className="flex-1">
                  <CourseCardView course={course} />
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <h2 className="mt-16 text-3xl font-semibold">One membership opens all of it.</h2>
      <p className="mt-3 max-w-2xl text-muted">
        Every course, with workbooks, quizzes and certificates. Cancel any time, with a {MONEY_BACK_GUARANTEE_DAYS}-day money-back guarantee.
      </p>
      <div className="mt-8">
        <PlanCards region={region} />
      </div>
      <p className="mt-4 text-sm text-muted">
        Prices in {region.currency.toUpperCase()}. {taxNote(region)}. Memberships renew automatically until you cancel. By joining you agree to our{" "}
        <Link href="/terms" className="underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/refunds" className="underline">
          refund policy
        </Link>
        .
      </p>
      <p className="mt-8 text-muted">
        Not ready?{" "}
        <Link href="/community" className="font-semibold text-navy-900 underline underline-offset-4">
          Watch free stories from other fathers
        </Link>
        .
      </p>
    </div>
  );
}
