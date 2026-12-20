import { describe, expect, it } from "vitest";
import { LEGAL, legalFact, missingLegalFacts } from "./legal";

describe("missingLegalFacts", () => {
  it("lists every fact still to fill in", () => {
    const blank = { ...LEGAL, entityName: null, noticeAddress: null, governingState: null, reviewedOn: null };
    expect(missingLegalFacts(blank)).toEqual(["entityName", "noticeAddress", "governingState", "reviewedOn (lawyer review)"]);
  });

  it("is empty once everything is filled in and reviewed", () => {
    const done = { ...LEGAL, entityName: "Example LLC", noticeAddress: "1 Main St", governingState: "Delaware", reviewedOn: "2027-01-05" };
    expect(missingLegalFacts(done)).toEqual([]);
  });
});

describe("legalFact", () => {
  it("marks unknown values visibly", () => {
    expect(legalFact(null)).toBe("[to be confirmed]");
    expect(legalFact("Delaware")).toBe("Delaware");
  });
});
