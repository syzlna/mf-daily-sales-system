import { useDemoSession } from "@/components/DemoSession";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, StatCard, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { TargetPeriod } from "@/components/TargetPeriod";
import { achievementPct, formatPct, formatRM } from "@/lib/calculations";
import { DEMO_MONTH, DEMO_OUTLETS, DEMO_REPORTS, DEMO_TODAY } from "@/lib/demo-data";
import { targetOverview, yearOverview } from "@/lib/target-planning";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [
    { title: "Outlet Dashboard — MF Mart" },
    { name: "description", content: "Recent sales, weekly progress and monthly and yearly target achievement for your MF Mart outlet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "Outlet Dashboard — MF Mart" },
    { property: "og:description", content: "Daily and monthly outlet sales performance." },
  ] }),
  component: OutletDashboard,
});

function OutletDashboard() {
  const [month, setMonth] = useState(DEMO_MONTH);
  const [asOf, setAsOf] = useState(DEMO_TODAY);
  const [view, setView] = useState<"month" | "year">("month");
  const { targets } = useDemoSession();
  const outlet = DEMO_OUTLETS[0];
  if (!outlet) return null;
  const monthly = targets[outlet.id] ?? Array.from({ length: 12 }, () => outlet.monthlyTarget);
  const monthTarget = monthly[Number(month.slice(5, 7)) - 1] ?? outlet.monthlyTarget;
  const overview = targetOverview(DEMO_REPORTS, outlet.id, month, asOf, monthTarget);
  const annual = yearOverview(DEMO_REPORTS, outlet.id, month.slice(0, 4), asOf, monthly);
  const mine = DEMO_REPORTS.filter((r) => r.outletId === outlet.id && r.date.startsWith(month) && r.date <= asOf).sort((a, b) => b.date.localeCompare(a.date));
  const monthName = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-MY", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <AppShell title={`${outlet.name} · Dashboard`}>
      <TargetPeriod month={month} asOf={asOf} onMonth={setMonth} onAsOf={setAsOf} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="Overview period">
          <Button variant={view === "month" ? "default" : "outline"} aria-pressed={view === "month"} onClick={() => setView("month")}>Monthly</Button>
          <Button variant={view === "year" ? "default" : "outline"} aria-pressed={view === "year"} onClick={() => setView("year")}>Yearly</Button>
        </div>
        <Button asChild><Link to="/report">New daily report</Link></Button>
      </div>
      {view === "month" ? <>
        <h2 className="mb-4 text-lg font-semibold">{monthName}</h2>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Recent sales total" value={overview.latest ? formatRM(overview.latest.actual) : "—"} sub={overview.latest ? `Latest report · ${overview.latest.date}` : "No submitted reports"} />
          <StatCard label="Monthly achieved sales" value={formatRM(overview.actual)} sub={`Min. target ${formatRM(monthTarget)}`} progress={overview.achievement} />
          <StatCard label="Monthly achievement" value={formatPct(overview.achievement)} sub={`${overview.daysLeft} calendar days remaining`} />
          <StatCard label="Remaining monthly target" value={formatRM(overview.remaining)} sub={overview.requiredPerDay === null ? "Month ended · target not reached" : `${formatRM(overview.requiredPerDay)} needed per remaining day`} />
        </div>
        <div className="mt-6 border-b pb-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Weekly achievement</h2><Button variant="outline" asChild><Link to="/performance">Detailed calculations</Link></Button></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{overview.weekly.map((week, index) => <div key={week.start} className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Week {index + 1}</h3><span className="text-xs text-muted-foreground">{week.elapsedDays === 0 ? "Upcoming" : week.end > asOf ? "In progress" : "Closed"}</span></div>
            <p className="mt-1 text-xs text-muted-foreground">{week.start.slice(5)} – {week.end.slice(5)}</p>
            <div className="mt-3 font-mono text-lg font-semibold">{week.elapsedDays === 0 ? "—" : formatRM(week.actual)}</div>
            <div className="mt-2 text-xs text-muted-foreground">Plan {formatRM(week.target)} · {week.elapsedDays === 0 ? "—" : formatPct(achievementPct(week.actual, week.target))}</div>
            <div className="mt-2 text-xs text-muted-foreground">{week.reports}/{week.days} days reported{week.days < 7 ? " (part week)" : ""}</div>
          </div>)}</div>
          <p className="mt-4 text-xs text-muted-foreground">Weeks run Monday–Sunday; the first and last week of a month can be shorter than 7 days. Weekends and Malaysian public holidays get a higher demo allocation. HQ target-setting is next. {overview.missingDays > 0 ? `${overview.missingDays} elapsed days have no submitted report.` : "All elapsed days reported."}</p>
        </div>
      </> : <>
        <h2 className="mb-4 text-lg font-semibold">{month.slice(0, 4)} · Yearly overview</h2>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Yearly target" value={formatRM(annual.target)} sub="Demo · sum of 12 monthly plans" />
          <StatCard label="Year-to-date recorded sales" value={formatRM(annual.actual)} sub={`Through ${asOf}`} />
          <StatCard label="Yearly achievement" value={formatPct(annual.achievement)} progress={annual.achievement} />
          <StatCard label="Remaining yearly target" value={formatRM(annual.remaining)} />
        </div>
        <section className="mt-6 border-b pb-6"><h2 className="mb-5 font-semibold">Monthly sales against target</h2>
          <ResponsiveContainer width="100%" height={280}><BarChart data={annual.months.map((item) => ({ name: new Date(`${item.month}-01T00:00:00Z`).toLocaleDateString("en", { month: "short", timeZone: "UTC" }), Sales: item.actual, Target: item.target }))}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} width={65} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} /><Tooltip formatter={(value: number) => formatRM(value)} /><Legend /><Bar dataKey="Sales" fill="var(--chart-1)" /><Bar dataKey="Target" fill="var(--chart-2)" />
          </BarChart></ResponsiveContainer>
          <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="py-3 pr-4">Month</th><th className="pr-4">Target</th><th className="pr-4">Recorded sales</th><th>Achieved</th></tr></thead><tbody>{annual.months.map((item) => <tr key={item.month} className="border-t"><td className="whitespace-nowrap py-3 pr-4">{item.month}</td><td className="whitespace-nowrap pr-4 font-mono">{formatRM(item.target)}</td><td className="whitespace-nowrap pr-4 font-mono">{item.reports ? formatRM(item.actual) : item.future ? "Upcoming" : "No reports"}</td><td className="font-mono">{item.reports ? formatPct(item.achievement) : "—"}</td></tr>)}</tbody></table></div>
          <p className="mt-3 text-xs text-muted-foreground">Demo targets repeat the existing monthly target. Only October has sample reports; other months are not recorded losses.</p>
        </section>
      </>}
      <section className="mt-6"><h2 className="font-semibold">Recent reports · {monthName}</h2>
        <div className="overflow-x-auto"><table className="mt-4 w-full text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="pb-2 pr-4">Date</th><th className="pr-4">Actual</th><th className="pr-4">Daily achieved</th><th>Status</th></tr></thead><tbody>{mine.slice(0, 7).map((r) => <tr key={r.id} className="border-t"><td className="whitespace-nowrap py-3 pr-4">{r.date}</td><td className="whitespace-nowrap pr-4 font-mono">{formatRM(r.actual)}</td><td className="pr-4 font-mono">{formatPct(achievementPct(r.actual, r.target))}</td><td><StatusBadge status={r.status} /></td></tr>)}</tbody></table></div>
        {mine.length === 0 && <p className="py-5 text-sm text-muted-foreground">No reports for this period.</p>}
        <p className="mt-3 text-xs text-muted-foreground">Reports stay open for amendment until 08:00 the next day, then the final version is sent to HQ.</p>
      </section>
    </AppShell>
  );
}
