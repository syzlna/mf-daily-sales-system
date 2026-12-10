import { describe, expect, it } from "vitest";
import { demoDailyPlan, recoveryPace, targetOverview, yearOverview } from "@/lib/target-planning";
import type { Report } from "@/lib/demo-data";

const report = (date: string, actual: number, status: Report["status"] = "Final"): Report => ({ id: date, outletId: "a", date, actual, target: 4000, customers: 20, buyers: 10, attendance: 2, sections: { "MF Mart": actual, "MF Jeans": 0, Beverage: 0, "Eco Bag": 0 }, status });

describe("target planning", () => {
  it("allocates the example October RM100K exactly with higher weekend plans", () => {
    const plan = demoDailyPlan("2026-10", 100000);
    expect(plan).toHaveLength(31);
    expect(Math.round(plan.reduce((sum, day) => sum + day.target, 0) * 100) / 100).toBe(100000);
    expect(plan.find((day) => day.date === "2026-10-03")?.target).toBeGreaterThan(plan[0]?.target ?? Infinity);
  });
  it("suggests RM10K daily for a RM30K gap with three days left", () => {
    expect(recoveryPace(100000, 70000, 3)).toEqual({ remaining: 30000, requiredPerDay: 10000 });
  });
  it("cannot suggest remaining-day sales after the month has ended", () => {
    expect(recoveryPace(100000, 70000, 0).requiredPerDay).toBeNull();
  });
  it("never asks for negative sales after achieving the target", () => {
    expect(recoveryPace(100000, 110000, 3)).toEqual({ remaining: 0, requiredPerDay: 0 });
  });
  it("rounds suggested daily sales upward to cover the gap", () => {
    expect(recoveryPace(100000, 99900, 3).requiredPerDay).toBe(33.34);
  });
  it("accumulates unique non-draft reports up to the closed date and flags missing days", () => {
    const overview = targetOverview([report("2026-10-01", 1000), report("2026-10-01", 2000), report("2026-10-02", 500, "Draft"), report("2026-10-29", 5000)], "a", "2026-10", "2026-10-28", 100000);
    expect(overview.actual).toBe(2000);
    expect(overview.daysLeft).toBe(3);
    expect(overview.missingDays).toBe(27);
    expect(overview.weekly.reduce((sum, week) => sum + week.actual, 0)).toBe(2000);
  });
  it("shows 12 months and achievement against a RM100 million annual plan", () => {
    const targets = [...Array.from({ length: 11 }, () => 8000000), 12000000];
    const overview = yearOverview([report("2026-01-01", 1000000), report("2026-10-01", 2000000)], "a", "2026", "2026-10-28", targets);
    expect(overview.months).toHaveLength(12);
    expect(overview.target).toBe(100000000);
    expect(overview.actual).toBe(3000000);
    expect(overview.achievement).toBe(3);
    expect(overview.remaining).toBe(97000000);
  });
  it("handles leap February and closed previous or future months", () => {
    expect(demoDailyPlan("2028-02", 100000)).toHaveLength(29);
    expect(targetOverview([], "a", "2026-09", "2026-10-28", 100000).daysLeft).toBe(0);
    expect(targetOverview([], "a", "2026-11", "2026-10-28", 100000).daysLeft).toBe(30);
  });
});
import { splitYearly, targetEntryError } from "@/lib/target-planning";
describe("HQ target entry", () => {
  it("splits a yearly target into 12 months summing exactly to the year", () => {
    const m = splitYearly(1000000);
    expect(m).toHaveLength(12);
    expect(m[0]).toBe(83333.33);
    expect(Math.round(m.reduce((a, b) => a + b, 0) * 100) / 100).toBe(1000000);
  });
  it("rejects blank or negative targets", () => {
    expect(targetEntryError("")).not.toBeNull();
    expect(targetEntryError("-5")).not.toBeNull();
    expect(targetEntryError("180000")).toBeNull();
  });
});

describe("Malaysian public holidays", () => {
  it("gives Merdeka Day the same higher weight as a weekend", async () => {
    const { demoDailyPlan } = await import("@/lib/target-planning");
    const plan = demoDailyPlan("2026-08", 100000);
    const merdeka = plan.find((d) => d.date === "2026-08-31"); // Monday
    const monday = plan.find((d) => d.date === "2026-08-24");
    expect(merdeka?.holiday).toBe("Merdeka Day");
    expect(merdeka!.target / monday!.target).toBeCloseTo(1.5, 2);
  });
});
