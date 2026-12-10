import { achievementPct, dailyVariance, remainingTarget } from "./calculations";
import type { Report } from "./demo-data";
import { holidayName } from "./malaysia-holidays";

/** Weekends and Malaysian public holidays are busier trading days. Demo weighting. */
export const PEAK_WEIGHT = 1.5;

const round = (value: number) => Math.round(value * 100) / 100;
export const monthLength = (month: string) => new Date(`${month}-01T00:00:00Z`).getUTCMonth() === 11
  ? 31 : new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
export const dateInMonth = (month: string, day: number) => `${month}-${String(day).padStart(2, "0")}`;

// Demo allocation only. HQ will replace this with explicitly saved daily plans.
export function demoDailyPlan(month: string, monthlyTarget: number) {
  const days = Array.from({ length: monthLength(month) }, (_, index) => {
    const date = dateInMonth(month, index + 1);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const holiday = holidayName(date);
    return { date, weekend, holiday, weight: weekend || holiday ? PEAK_WEIGHT : 1 };
  });
  const totalWeight = days.reduce((sum, day) => sum + day.weight, 0);
  let allocated = 0;
  return days.map((day, index) => {
    const target = index === days.length - 1 ? round(monthlyTarget - allocated) : round(monthlyTarget * day.weight / totalWeight);
    allocated = round(allocated + target);
    return { date: day.date, weekend: day.weekend, holiday: day.holiday, target };
  });
}

export function recoveryPace(target: number, actual: number, daysLeft: number) {
  const remaining = remainingTarget(target, actual);
  return { remaining, requiredPerDay: remaining === 0 ? 0 : daysLeft > 0 ? Math.ceil(remaining / daysLeft * 100) / 100 : null };
}

export function targetOverview(reports: Report[], outletId: string, month: string, asOf: string, monthlyTarget: number) {
  const plan = demoDailyPlan(month, monthlyTarget);
  const byDate = new Map<string, Report>();
  for (const report of reports) {
    if (report.outletId === outletId && report.date.startsWith(month) && report.date <= asOf && report.status !== "Draft") byDate.set(report.date, report);
  }
  let cumulativeActual = 0;
  let cumulativeTarget = 0;
  const daily = plan.map((day) => {
    const elapsed = day.date <= asOf;
    const report = byDate.get(day.date);
    if (elapsed) {
      cumulativeTarget = round(cumulativeTarget + day.target);
      cumulativeActual = round(cumulativeActual + (report?.actual ?? 0));
    }
    return { ...day, elapsed, report, actual: report?.actual ?? null,
      cumulativeActual: elapsed ? cumulativeActual : null,
      cumulativeTarget: elapsed ? cumulativeTarget : null,
      cumulativeVariance: elapsed ? dailyVariance(cumulativeTarget, cumulativeActual) : null };
  });
  const daysLeft = daily.filter((day) => !day.elapsed).length;
  const elapsedDays = daily.length - daysLeft;
  const latest = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))[0];
  // Monday–Sunday weeks, clipped at the selected month's boundaries.
  const weekly: { start: string; end: string; target: number; actual: number; reports: number; elapsedDays: number; days: number }[] = [];
  for (const day of daily) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekly.length === 0 || weekday === 1) weekly.push({ start: day.date, end: day.date, target: 0, actual: 0, reports: 0, elapsedDays: 0, days: 0 });
    const week = weekly.at(-1);
    if (!week) continue;
    week.end = day.date;
    week.days += 1;
    week.target = round(week.target + day.target);
    if (day.elapsed) week.elapsedDays += 1;
    if (day.report) { week.actual = round(week.actual + day.report.actual); week.reports += 1; }
  }
  return { daily, weekly, latest, actual: cumulativeActual, plannedToDate: cumulativeTarget,
    variance: dailyVariance(cumulativeTarget, cumulativeActual), achievement: achievementPct(cumulativeActual, monthlyTarget),
    missingDays: elapsedDays - byDate.size, elapsedDays, daysLeft, ...recoveryPace(monthlyTarget, cumulativeActual, daysLeft) };
}

export function yearOverview(reports: Report[], outletId: string, year: string, asOf: string, monthlyTargets: number[]) {
  const months = Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    const byDate = new Map<string, number>();
    for (const report of reports) {
      if (report.outletId === outletId && report.date.startsWith(month) && report.date <= asOf && report.status !== "Draft") byDate.set(report.date, report.actual);
    }
    const actual = round([...byDate.values()].reduce((sum, value) => sum + value, 0));
    const target = monthlyTargets[index] ?? 0;
    return { month, target, actual, reports: byDate.size, future: `${month}-01` > asOf, achievement: achievementPct(actual, target) };
  });
  const actual = round(months.reduce((sum, month) => sum + month.actual, 0));
  const target = round(months.reduce((sum, month) => sum + month.target, 0));
  return { months, actual, target, achievement: achievementPct(actual, target), remaining: remainingTarget(target, actual) };
}
/** Split a yearly target into 12 monthly targets; any rounding remainder goes to December. */
export function splitYearly(yearly: number) {
  const each = Math.floor(yearly / 12 * 100) / 100;
  return Array.from({ length: 12 }, (_, i) => i === 11 ? round(yearly - each * 11) : each);
}

export function targetEntryError(value: string) {
  if (value.trim() === "") return "Target is required.";
  const n = Number(value);
  return !Number.isFinite(n) || n < 0 ? "Target must be a non-negative number." : null;
}
