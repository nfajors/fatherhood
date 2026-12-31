/**
 * "Find your starting point": three questions asked before the plans are shown,
 * and the courses they point to. Pure, so it can be tested without a database.
 */
import type { Category } from "@/lib/config";
import { isCoachStage, type CoachStage } from "@/lib/coach/policy";

/** Course categories that fit each stage, best fit first. */
export const STAGE_CATEGORIES: Record<CoachStage, Category[]> = {
  considering: ["Expectant", "Research", "Presence"],
  expecting: ["Expectant", "New Dads"],
  new_dad: ["New Dads", "Presence"],
  young_kids: ["Discipline", "Presence"],
  school_age: ["School-age", "Discipline"],
  teens: ["Teens", "Presence"],
  adult_kids: ["Presence", "Personal Stories"],
};

/** What he most wants; `category` is null where the stage alone should decide. */
export const START_FOCUSES = {
  presence: { label: "Being more present with my kids", short: "being more present", category: "Presence" },
  discipline: { label: "Discipline without losing my temper", short: "calmer discipline", category: "Discipline" },
  work: { label: "Balancing work and family", short: "balancing work and family", category: "Work-Family" },
  coparenting: { label: "Co-parenting well", short: "co-parenting well", category: "Co-parenting" },
  ready: { label: "Getting ready for what's next", short: "getting ready for what's next", category: null },
} as const satisfies Record<string, { label: string; short: string; category: Category | null }>;

export type StartFocus = keyof typeof START_FOCUSES;

export const START_TIMES = {
  daily: { label: "About 10 minutes a day", minutesPerWeek: 70 },
  some: { label: "About 30 minutes a week", minutesPerWeek: 30 },
  hour: { label: "About an hour a week", minutesPerWeek: 60 },
} as const;

export type StartTime = keyof typeof START_TIMES;

export type StartAnswers = { stage: CoachStage; focus: StartFocus; time: StartTime };

/** The answers in a query string, or null until all three are valid. */
export function parseAnswers(params: { stage?: string; focus?: string; time?: string }): StartAnswers | null {
  const { stage, focus, time } = params;
  if (!stage || !isCoachStage(stage)) return null;
  if (!focus || !(focus in START_FOCUSES)) return null;
  if (!time || !(time in START_TIMES)) return null;
  return { stage, focus: focus as StartFocus, time: time as StartTime };
}

/**
 * Up to `limit` courses for these answers: the focus first, then the stage's
 * categories in order. Courses that match neither fill the remaining places in
 * catalog order, so the plan is never empty while courses exist.
 */
export function pickCourses<T extends { category: string | null }>(courses: T[], answers: Pick<StartAnswers, "stage" | "focus">, limit = 3): T[] {
  const focus = START_FOCUSES[answers.focus].category;
  const stage: string[] = STAGE_CATEGORIES[answers.stage];
  const score = (course: T) => {
    if (!course.category) return 0;
    const rank = stage.indexOf(course.category);
    return (course.category === focus ? 10 : 0) + (rank === -1 ? 0 : stage.length - rank);
  };
  return courses
    .map((course, index) => ({ course, index, score: score(course) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.course);
}

/** Weeks to finish a course at the pace he chose; at least one. */
export function weeksToFinish(totalSeconds: number, time: StartTime): number {
  return Math.max(1, Math.ceil(totalSeconds / 60 / START_TIMES[time].minutesPerWeek));
}
