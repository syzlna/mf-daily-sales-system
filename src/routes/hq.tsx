import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, StatCard } from "@/components/AppShell";
import { achievementPct, formatPct, formatRM, monthToDate } from "@/lib/calculations";
import { DEMO_MONTH, DEMO_NOW, DEMO_OUTLETS, DEMO_REPORTS, DEMO_TODAY, OUTLET_GROUPS } from "@/lib/demo-data";
import { useDemoSession } from "@/components/DemoSession";
import { targetOverview } from "@/lib/target-planning";

export const Route = createFileRoute("/hq")({
  head: () => ({ meta: [
    { title: "HQ Dashboard — MF Mart" },
    { name: "description", content: "Cross-outlet sales performance, targets and outstanding reports." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "HQ Dashboard — MF Mart" },
    { property: "og:description", content: "Centralised sales monitoring for MF Mart HQ." },
  ] }),
  component: HQ,
});

function HQ() {
  const { targets } = useDemoSession();
  const [from, setFrom] = useState(`${DEMO_MONTH}-01`);
  const [to, setTo] = useState(DEMO_TODAY);
  const [group, setGroup] = useState("all");
  const [outlet, setOutlet] = useState("all");

  const groupOutlets = DEMO_OUTLETS.filter((o) => o.active && (group === "all" || o.group === group));
  const active = groupOutlets.filter((o) => outlet === "all" || o.id === outlet);
  const rows = useMemo(() => DEMO_REPORTS.filter((r) =>
    r.date >= from && r.date <= to && active.some((o) => o.id === r.outletId) &&
    r.status === "Final"), [from, to, group, outlet]);

  const sales = rows.reduce((a, r) => a + r.actual, 0);
  const target = rows.reduce((a, r) => a + r.target, 0);
  const finals = DEMO_REPORTS.filter((r) => r.status === "Final");
  const mtd = active.reduce((a, o) => a + monthToDate(finals, o.id, DEMO_MONTH), 0);
  const mTarget = active.reduce((a, o) => a + o.monthlyTarget, 0);

  const perOutlet = active.map((o) => {
    const rs = rows.filter((r) => r.outletId === o.id);
    const a = rs.reduce((s, r) => s + r.actual, 0), t = rs.reduce((s, r) => s + r.target, 0);
    return { name: o.name, Actual: a, Target: t, pct: achievementPct(a, t) ?? 0 };
  }).sort((a, b) => b.Actual - a.Actual);

  const dates = [...new Set(rows.map((r) => r.date))].sort();
  const trend = dates.map((d) => ({ date: d.slice(8), Sales: rows.filter((r) => r.date === d).reduce((s, r) => s + r.actual, 0) }));

  const lastFinalDay = finals.reduce((m, r) => (r.date > m ? r.date : m), "");
  const missing = active.filter((o) => !finals.some((r) => r.outletId === o.id && r.date === lastFinalDay));
  // Action list: outlets behind their plan-to-date for the month, worst first.
  const behind = active.map((o) => {
    const ov = targetOverview(finals, o.id, DEMO_MONTH, lastFinalDay, targets[o.id]?.[Number(DEMO_MONTH.slice(5, 7)) - 1] ?? o.monthlyTarget);
    return { name: o.name, pace: achievementPct(ov.actual, ov.plannedToDate) ?? 0, perDay: ov.requiredPerDay };
  }).filter((x) => x.pace < 100).sort((a, b) => a.pace - b.pace);

  return (
    <AppShell title="HQ Dashboard">
      <p className="mb-3 text-xs text-muted-foreground">HQ sees final reports only — outlets can amend until 08:00 the next day (demo clock: {DEMO_NOW.replace("T", " ")}).</p>
      <div className="neu mb-6 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="neu-input text-sm" aria-label="From" />
        <input type="date" value={to} onChange={e => setTo(e.target.value)} className="neu-input text-sm" aria-label="To" />
        <select value={group} onChange={(e) => { setGroup(e.target.value); setOutlet("all"); }} className="neu-input text-sm" aria-label="Group">
          <option value="all">All groups</option>{OUTLET_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={outlet} onChange={(e) => setOutlet(e.target.value)} className="neu-input text-sm" aria-label="Outlet">
          <option value="all">{group === "all" ? "All active outlets" : `All ${group} outlets`}</option>
          {groupOutlets.map((o) => <option key={o.id} value={o.id}>{o.name} — {o.location}</option>)}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total sales (period)" value={formatRM(sales)} sub={`${rows.length} reports`} />
        <StatCard label="Total daily target" value={formatRM(target)} />
        <StatCard label="Overall achievement" value={formatPct(achievementPct(sales, target))} progress={achievementPct(sales, target)} />
        <StatCard label="Month-to-date" value={formatRM(mtd)} sub={`${formatPct(achievementPct(mtd, mTarget))} of monthly target`} progress={achievementPct(mtd, mTarget)} />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="neu p-5"><h2 className="mb-4 font-semibold">Outlet comparison</h2>
          <ResponsiveContainer width="100%" height={260}><BarChart data={perOutlet}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={11} />
            <Tooltip formatter={(v: number) => formatRM(v)} /><Legend />
            <Bar dataKey="Actual" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /><Bar dataKey="Target" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        <div className="neu p-5"><h2 className="mb-4 font-semibold">Daily sales trend</h2>
          <ResponsiveContainer width="100%" height={260}><LineChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="date" fontSize={12} /><YAxis fontSize={11} />
            <Tooltip formatter={(v: number) => formatRM(v)} /><Line type="monotone" dataKey="Sales" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} />
          </LineChart></ResponsiveContainer></div>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <List title="Best by sales" items={perOutlet.map((p) => [p.name, formatRM(p.Actual)])} />
        <List title="Best by achievement" items={[...perOutlet].sort((a, b) => b.pct - a.pct).map((p) => [p.name, formatPct(p.pct)])} />
        <List title={`Missing final reports (${lastFinalDay})`} items={missing.map((o) => [o.name, "—"])} empty="All submitted" />
        <List title="Needs action · behind plan" items={behind.map((b) => [b.name, `${formatPct(b.pace)} of plan`])} empty="All outlets on plan" />
      </div>
      <div className="neu mt-6 p-5"><h2 className="font-semibold">Suggested actions</h2>
        {behind.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Every outlet is on or ahead of its plan to date.</p> :
          <ul className="mt-3 space-y-2 text-sm">{behind.map((b) => <li key={b.name}>• <b>{b.name}</b> is at {formatPct(b.pace)} of plan to date — needs {b.perDay === null ? "—" : formatRM(b.perDay)} per remaining day. Follow up with the outlet on staffing, promotions and top-selling sections.</li>)}</ul>}
      </div>
    </AppShell>
  );
}

function List({ title, items, empty = "None" }: { title: string; items: string[][]; empty?: string }) {
  return (
    <div className="neu p-5"><h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> :
        <ul className="space-y-2 text-sm">{items.slice(0, 6).map(([a = "", b = ""]) => <li key={a + b} className="flex justify-between gap-2"><span className="truncate">{a}</span><span className="font-mono text-muted-foreground">{b}</span></li>)}</ul>}
    </div>
  );
}
