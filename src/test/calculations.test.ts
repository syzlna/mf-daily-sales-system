import { describe, expect, it } from "vitest";
import {
  achievementPct, avgSpend, dailyVariance, hasDiscrepancy, monthToDate,
  remainingTarget, sectionTotal,
  amendDeadline, submittedStatus,
  reportedSections, selectedSectionSales, sectionInputErrors, whatsappSummary, type Section,
} from "@/lib/calculations";

describe("daily report amendment window", () => {
  it("can be amended until 08:00 the next day, then becomes final", () => {
    expect(amendDeadline("2026-10-21")).toBe("2026-10-22T08:00");
    expect(amendDeadline("2026-10-31")).toBe("2026-11-01T08:00");
    expect(submittedStatus("2026-10-21", "2026-10-22T07:59")).toBe("Open");
    expect(submittedStatus("2026-10-21", "2026-10-22T08:00")).toBe("Final");
  });
});

describe("selectable report sections", () => {
  const values: Record<Section, string> = { "MF Mart": "1000", "MF Jeans": "500", Beverage: "", "Eco Bag": "0" };
  it("includes only chosen sections in report amounts and totals", () => {
    const sales = selectedSectionSales(["MF Mart", "Eco Bag"], values);
    expect(sales).toEqual({ "MF Mart": 1000, "Eco Bag": 0 });
    expect(sectionTotal(sales)).toBe(1000);
    expect(reportedSections(sales)).toEqual(["MF Mart", "Eco Bag"]);
  });
  it("requires input for selected sections but not unselected sections", () => {
    expect(sectionInputErrors(["MF Mart", "Eco Bag"], values)).toEqual([]);
    expect(sectionInputErrors(["Beverage"], values)).toHaveLength(1);
    expect(sectionInputErrors([], values)).toHaveLength(1);
    expect(sectionInputErrors(["MF Mart"], { ...values, "MF Mart": "-1" })).toHaveLength(1);
    expect(sectionInputErrors(["MF Mart"], { ...values, "MF Mart": "Infinity" })).toHaveLength(1);
  });
  it("exports only selected amounts in the WhatsApp report, including zero sales", () => {
    const summary = whatsappSummary({ date: "2026-10-21", outletName: "Demo outlet", target: 1000, actual: 1000, customers: 40, buyers: 30, sections: selectedSectionSales(["MF Mart", "Eco Bag"], values) });
    expect(summary.split("\n").filter((line) => line.startsWith("- "))).toEqual(["- MF Mart: RM 1,000.00", "- Eco Bag: RM 0.00"]);
  });
});

describe("calculations", () => {
  it("variance is target minus actual", () => {
    expect(dailyVariance(5000, 4200)).toBe(800);
    expect(dailyVariance(5000, 5600)).toBe(-600);
  });
  it("achievement % and safe zero target", () => {
    expect(achievementPct(4200, 5000)).toBe(84);
    expect(achievementPct(100, 0)).toBeNull();
  });
  it("average spend handles zero buyers", () => {
    expect(avgSpend(1000, 40)).toBe(25);
    expect(avgSpend(1000, 0)).toBeNull();
  });
  it("section total sums four sections and flags discrepancy", () => {
    const s = { "MF Mart": 1000, "MF Jeans": 500, Beverage: 250.5, "Eco Bag": 49.5 };
    expect(sectionTotal(s)).toBe(1800);
    expect(hasDiscrepancy(s, 1800)).toBe(false);
    expect(hasDiscrepancy(s, 1900)).toBe(true);
  });
  it("month-to-date skips drafts, other months and duplicate dates", () => {
    const r = [
      { outletId: "a", date: "2026-10-01", actual: 1000, status: "Final" as const },
      { outletId: "a", date: "2026-10-01", actual: 1000, status: "Open" as const },
      { outletId: "a", date: "2026-10-02", actual: 500, status: "Draft" as const },
      { outletId: "a", date: "2026-09-30", actual: 900, status: "Final" as const },
      { outletId: "b", date: "2026-10-01", actual: 700, status: "Final" as const },
    ];
    expect(monthToDate(r, "a", "2026-10")).toBe(1000);
  });
  it("remaining target never negative", () => {
    expect(remainingTarget(100000, 40000)).toBe(60000);
    expect(remainingTarget(100000, 120000)).toBe(0);
  });
});
