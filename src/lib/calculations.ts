// Business rules for MF Mart daily sales. Pure functions so they are easy to test
// and to port to the PHP/MySQL version.

export const SECTIONS = ["MF Mart", "MF Jeans", "Beverage", "Eco Bag"] as const;
export type Section = (typeof SECTIONS)[number];
export type SectionSales = Partial<Record<Section, number>>;

/** Missing sections are not offered by the outlet; zero is a reported amount. */
export const reportedSections = (sales: SectionSales) =>
  SECTIONS.filter((section) => sales[section] !== undefined);

export function selectedSectionSales(selected: readonly Section[], values: Record<Section, string>): SectionSales {
  return Object.fromEntries(selected.map((section) => [section, Number(values[section]) || 0]));
}

export function sectionInputErrors(selected: readonly Section[], values: Record<Section, string>) {
  if (selected.length === 0) return ["Select at least one sales section."];
  return selected.flatMap((section) => {
    if (values[section].trim() === "") return [`${section} sales is required.`];
    const value = Number(values[section]);
    return Number.isFinite(value) && value >= 0 ? [] : [`${section} sales must be a non-negative number.`];
  });
}
/** Open = outlet may still amend (until 08:00 next day). Final = locked and visible to HQ. */
export type ReportStatus = "Draft" | "Open" | "Final";

/** Amendment deadline: 08:00 on the day after the report date (local Malaysia time, "YYYY-MM-DDTHH:mm"). */
export function amendDeadline(reportDate: string) {
  const d = new Date(`${reportDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return `${d.toISOString().slice(0, 10)}T08:00`;
}
/** A submitted report is Open until the deadline, then Final. `now` is local "YYYY-MM-DDTHH:mm". */
export const submittedStatus = (reportDate: string, now: string): ReportStatus => (now < amendDeadline(reportDate) ? "Open" : "Final");

const round2 = (n: number) => Math.round(n * 100) / 100;

/** 1. Variance (N/T) = Target − Actual. Positive = shortfall, negative = exceeded. */
export const dailyVariance = (target: number, actual: number) => round2(target - actual);

/** 2. Achievement % = Actual ÷ Target × 100. Returns null if target is 0. */
export const achievementPct = (actual: number, target: number): number | null =>
  target > 0 ? round2((actual / target) * 100) : null;

/** 3. Month-to-date = sum of valid (non-draft) reports for outlet+month, one per date. */
export function monthToDate(
  reports: { outletId: string; date: string; actual: number; status: ReportStatus }[],
  outletId: string,
  month: string, // "YYYY-MM"
) {
  const byDate = new Map<string, number>();
  for (const r of reports) {
    if (r.outletId !== outletId || !r.date.startsWith(month)) continue;
    if (r.status === "Draft") continue;
    byDate.set(r.date, r.actual); // a date is never counted twice
  }
  return round2([...byDate.values()].reduce((a, b) => a + b, 0));
}

/** 5. Remaining = Monthly target − MTD (never below 0). */
export const remainingTarget = (monthlyTarget: number, mtd: number) =>
  round2(Math.max(0, monthlyTarget - mtd));

/** 6. Average spend per buying customer. Returns null if no buyers. */
export const avgSpend = (actual: number, buyers: number): number | null =>
  buyers > 0 ? round2(actual / buyers) : null;

/** 7. Section total. */
export const sectionTotal = (s: Partial<Record<Section, number>>) =>
  round2(SECTIONS.reduce((sum, k) => sum + (Number(s[k]) || 0), 0));

/** Section total must match reported actual sales (to the sen). */
export const hasDiscrepancy = (sections: Partial<Record<Section, number>>, actual: number) =>
  Math.abs(sectionTotal(sections) - actual) >= 0.01;

export const formatRM = (n: number) =>
  "RM " + n.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPct = (n: number | null) => (n === null ? "—" : `${n.toFixed(1)}%`);

export const dayOfWeek = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-MY", { weekday: "long" }) : "";

export function whatsappSummary(r: {
  date: string; outletName: string; target: number; actual: number;
  customers: number; buyers: number; sections: SectionSales;
}) {
  const pct = achievementPct(r.actual, r.target);
  return [
    "MF MART DAILY SALES REPORT",
    `Date: ${r.date}`,
    `Outlet: ${r.outletName}`,
    `HQ Daily Target: ${formatRM(r.target)}`,
    `Actual Sales: ${formatRM(r.actual)}`,
    `Variance (N/T): ${formatRM(dailyVariance(r.target, r.actual))}`,
    `Target Achievement: ${pct === null ? "N/A" : pct.toFixed(1) + "%"}`,
    `Customer Count: ${r.customers}`,
    `Buying Customers: ${r.buyers}`,
    "Section Sales:",
    ...reportedSections(r.sections).map((s) => `- ${s}: ${formatRM(r.sections[s] ?? 0)}`),
  ].join("\n");
}
