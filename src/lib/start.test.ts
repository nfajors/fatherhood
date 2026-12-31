import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/config";
import { parseAnswers, pickCourses, STAGE_CATEGORIES, START_FOCUSES, weeksToFinish } from "./start";

const course = (title: string, category: string | null) => ({ title, category });

describe("start plan", () => {
  it("only uses categories that exist", () => {
    const known: readonly string[] = CATEGORIES;
    for (const list of Object.values(STAGE_CATEGORIES)) for (const c of list) expect(known).toContain(c);
    for (const focus of Object.values(START_FOCUSES)) if (focus.category) expect(known).toContain(focus.category);
  });

  it("needs all three answers to be valid", () => {
    expect(parseAnswers({})).toBeNull();
    expect(parseAnswers({ stage: "teens", focus: "presence" })).toBeNull();
    expect(parseAnswers({ stage: "nope", focus: "presence", time: "daily" })).toBeNull();
    expect(parseAnswers({ stage: "teens", focus: "presence", time: "daily" })).toEqual({ stage: "teens", focus: "presence", time: "daily" });
  });

  it("puts the focus first, then the stage, then the rest in catalog order", () => {
    const catalog = [course("Research", "Research"), course("Teens", "Teens"), course("Calm", "Discipline"), course("Uncategorized", null), course("Presence", "Presence")];
    const picked = pickCourses(catalog, { stage: "teens", focus: "discipline" });
    expect(picked.map((c) => c.title)).toEqual(["Calm", "Teens", "Presence"]);
  });

  it("falls back to the catalog when nothing matches", () => {
    const catalog = [course("A", "Research"), course("B", null)];
    expect(pickCourses(catalog, { stage: "teens", focus: "coparenting" }).map((c) => c.title)).toEqual(["A", "B"]);
    expect(pickCourses([], { stage: "teens", focus: "ready" })).toEqual([]);
  });

  it("paces a course by the time he has", () => {
    expect(weeksToFinish(140 * 60, "daily")).toBe(2);
    expect(weeksToFinish(140 * 60, "some")).toBe(5);
    expect(weeksToFinish(0, "hour")).toBe(1);
  });
});
