import { useDemoSession } from "@/components/DemoSession";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, StatCard } from "@/components/AppShell";
import { TargetPeriod } from "@/components/TargetPeriod";
import { formatPct, formatRM } from "@/lib/calculations";
import { DEMO_MONTH, DEMO_OUTLETS, DEMO_REPORTS, DEMO_TODAY } from "@/lib/demo-data";
import { targetOverview, yearOverview } from "@/lib/target-planning";

export const Route = createFileRoute("/performance")({
  head: () => ({ meta: [
    { title: "Target Calculations — MF Mart" },
    { name: "description", content: "Daily and cumulative sales variance, remaining targets and recovery pace for MF Mart outlets." },
    { property: "og:title", content: "Target Calculations — MF Mart" },
    { property: "og:description", content: "Monthly and yearly sales target calculations and required daily achievement." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Performance,
});

function Performance() {
  const [month, setMonth] = useState(DEMO_MONTH);
  const [asOf, setAsOf] = useState(DEMO_TODAY);
  const { targets } = useDemoSession();
  const outlet = DEMO_OUTLETS[0];
  if (!outlet) return null;
  const monthly = targets[outlet.id] ?? Array.from({ length: 12 }, () => outlet.monthlyTarget);
  const monthTarget = monthly[Number(month.slice(5, 7)) - 1] ?? outlet.monthlyTarget;
  const overview = targetOverview(DEMO_REPORTS, outlet.id, month, asOf, monthTarget);
  const annual = yearOverview(DEMO_REPORTS, outlet.id, month.slice(0, 4), asOf, monthly);
  const chartData = overview.daily.map((d) => ({ day: d.date.slice(8), holiday: d.holiday, Plan: d.target, Sales: d.actual, "Planned cumulative": d.cumulativeTarget ?? null, "Cumulative sales": d.cumulativeActual }));
  const holidays = overview.daily.filter((d) => d.holiday);
  const yearEnd = `${month.slice(0, 4)}-12-31`;
  const yearStart = `${month.slice(0, 4)}-01-01`;
  const yearDays = asOf < yearStart ? (new Date(`${yearEnd}T00:00:00Z`).getTime() - new Date(`${yearStart}T00:00:00Z`).getTime()) / 86400000 + 1 : Math.max(0, Math.round((new Date(`${yearEnd}T00:00:00Z`).getTime() - new Date(`${asOf}T00:00:00Z`).getTime()) / 86400000));
  const yearPace = annual.remaining === 0 ? 0 : yearDays > 0 ? Math.ceil(annual.remaining / yearDays * 100) / 100 : null;
  return <AppShell title="Target Calculations">
    <TargetPeriod month={month} asOf={asOf} onMonth={setMonth} onAsOf={setAsOf} />
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{outlet.name} · {month}</h2><span className="text-xs text-muted-foreground">As of end of {asOf}</span></div>
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Monthly target" value={formatRM(monthTarget)} />
      <StatCard label="Cumulative recorded sales" value={formatRM(overview.actual)} sub={`${formatPct(overview.achievement)} of monthly target`} />
      <StatCard label="Planned cumulative target" value={formatRM(overview.plannedToDate)} sub={`${overview.elapsedDays} elapsed calendar days`} />
      <StatCard label="Cumulative variance (N/T)" value={formatRM(overview.variance)} sub={overview.variance > 0 ? "Shortfall against plan to date" : overview.variance < 0 ? "Ahead of plan to date" : "On plan"} />
    </div>
    <section className="mt-6 border-y py-6">
      <h2 className="font-semibold">Month-end recovery pace</h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-3">
        <div><div className="text-xs text-muted-foreground">Remaining sales needed</div><div className="mt-2 font-mono text-xl font-semibold">{formatRM(overview.remaining)}</div></div>
        <div><div className="text-xs text-muted-foreground">Remaining calendar days</div><div className="mt-2 font-mono text-xl font-semibold">{overview.daysLeft}</div></div>
        <div><div className="text-xs text-muted-foreground">Suggested average per remaining day</div><div className="mt-2 font-mono text-xl font-semibold text-primary">{overview.requiredPerDay === null ? "—" : formatRM(overview.requiredPerDay)}</div></div>
      </div>
      <div className="mt-5 rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
        {overview.remaining === 0 ? "Monthly target achieved." : overview.requiredPerDay === null ? "The month has ended with a remaining shortfall." : `Push for at least ${formatRM(overview.requiredPerDay)} on average per remaining day to reach the monthly target.`}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Calendar-day estimate, excluding the selected closed date; not a guaranteed forecast. {overview.missingDays > 0 ? `${overview.missingDays} elapsed days are missing submitted reports, so the remaining gap may be overstated.` : "All elapsed days have submitted reports."}</p>
    </section>
    <section className="mt-6"><h2 className="font-semibold">Cumulative sales vs plan</h2>
      <p className="mt-1 text-xs text-muted-foreground">If the blue line is below the yellow line, the outlet is behind plan.</p>
      <div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} width={60} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v: number) => formatRM(v)} /><Legend />
        <Line dataKey="Planned cumulative" stroke="var(--chart-2)" strokeWidth={2} dot={false} strokeDasharray="5 4" />
        <Line dataKey="Cumulative sales" stroke="var(--chart-1)" strokeWidth={3} dot={false} connectNulls={false} />
      </LineChart></ResponsiveContainer></div>
    </section>
    <section className="mt-8"><h2 className="font-semibold">Daily sales vs daily plan</h2>
      <p className="mt-1 text-xs text-muted-foreground">Blue bars met the day's plan, red bars fell short. Taller grey plan bars are weekends and public holidays.</p>
      <div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} width={60} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v: number) => formatRM(v)} labelFormatter={(label: string, items) => { const h = items?.[0]?.payload?.holiday; return h ? `${label} · ${h}` : label; }} /><Legend />
        <Bar dataKey="Plan" fill="var(--muted)" stroke="var(--border)" />
        <Bar dataKey="Sales">{chartData.map((d) => <Cell key={d.day} fill={d.Sales !== null && d.Sales >= d.Plan ? "var(--success)" : "var(--destructive)"} />)}</Bar>
      </ComposedChart></ResponsiveContainer></div>
      {holidays.length > 0 && <p className="mt-3 text-sm"><span className="font-medium">Public holidays this month:</span> {holidays.map((d) => `${d.date.slice(8)} ${d.holiday}`).join(" · ")}</p>}
      <details className="mt-4 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">Show day-by-day numbers</summary>
      <div className="mt-3 overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-xs sm:text-sm">
        <thead className="text-xs text-muted-foreground"><tr>{["Date", "Day", "Plan", "Sales", "Daily variance", "Cumulative variance"].map((label) => <th className="py-2 pr-5" key={label}>{label}</th>)}</tr></thead>
        <tbody>{overview.daily.map((day) => <tr key={day.date} className={`border-t ${day.weekend || day.holiday ? "bg-accent/30" : ""}`}>
          <td className="py-2 pr-5">{day.date}</td><td className="pr-5">{new Date(`${day.date}T00:00:00Z`).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })}{day.holiday ? ` · ${day.holiday}` : ""}</td>
          <td className="pr-5 font-mono">{formatRM(day.target)}</td><td className="pr-5 font-mono">{day.actual === null ? day.elapsed ? "Missing" : "Upcoming" : formatRM(day.actual)}</td>
          <td className={`pr-5 font-mono ${day.actual !== null && day.actual < day.target ? "text-destructive" : "text-success"}`}>{day.actual === null ? "—" : formatRM(Math.round((day.target - day.actual) * 100) / 100)}</td>
          <td className="pr-5 font-mono">{day.cumulativeVariance === null ? "—" : formatRM(day.cumulativeVariance)}</td>
        </tr>)}</tbody>
      </table></div></details>
      <p className="mt-2 text-xs text-muted-foreground">Demo plan: weekends and Malaysian public holidays carry 1.5× weekday weight. Positive variance = shortfall.</p>
    </section>
    <section className="mt-8 border-t pt-6"><h2 className="mb-4 font-semibold">{month.slice(0, 4)} · Yearly accumulation</h2>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Annual target" value={formatRM(annual.target)} sub="Demo · sum of 12 monthly plans" />
        <StatCard label="Year-to-date recorded sales" value={formatRM(annual.actual)} sub={`${formatPct(annual.achievement)} achieved`} />
        <StatCard label="Remaining annual target" value={formatRM(annual.remaining)} />
        <StatCard label="Daily pace to year end" value={yearPace === null ? "—" : formatRM(yearPace)} sub={`${yearDays} calendar days remaining`} />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Only October has sample sales. Annual recovery estimates are provisional until all elapsed months have complete reports.</p>
    </section>
  </AppShell>;
}