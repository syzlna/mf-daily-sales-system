import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { SECTIONS, achievementPct, formatPct, formatRM, hasDiscrepancy, reportedSections } from "@/lib/calculations";
import { DEMO_OUTLETS, DEMO_REPORTS, outletName, type Report } from "@/lib/demo-data";

export const Route = createFileRoute("/review")({
  head: () => ({ meta: [
    { title: "Outlet Reports & Export — MF Mart" },
    { name: "description", content: "View final outlet daily sales reports and export them." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "Outlet Reports — MF Mart" },
    { property: "og:description", content: "Final outlet reports and exports." },
  ] }),
  component: Review,
});

function Review() {
  const [reports, setReports] = useState<Report[]>(() => DEMO_REPORTS.filter((r) => r.status === "Final"));
  const [outlet, setOutlet] = useState("all");
  const [status, setStatus] = useState("all");
  const [sel, setSel] = useState<Report | null>(null);

  const rows = useMemo(() => reports.filter((r) => (outlet === "all" || r.outletId === outlet) && (status === "all" || r.status === status))
    .sort((a, b) => b.date.localeCompare(a.date)), [reports, outlet, status]);

  const exportCsv = () => {
    const head = ["Date", "Outlet", "Target", "Actual", "Achievement %", ...SECTIONS, "Status", "Submitted"];
    const lines = rows.map((r) => [r.date, outletName(r.outletId), r.target.toFixed(2), r.actual.toFixed(2), achievementPct(r.actual, r.target)?.toFixed(1) ?? "",
      ...SECTIONS.map((s) => r.sections[s]?.toFixed(2) ?? ""), r.status, r.submittedAt ?? ""].map((v) => `"${v}"`).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mf-mart-reports-demo.csv"; a.click();
  };

  return (
    <AppShell title="Outlet Reports">
      <div className="no-print neu mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:flex lg:items-center">
        <select value={outlet} onChange={(e) => setOutlet(e.target.value)} className="neu-input text-sm lg:w-auto lg:max-w-[220px]" aria-label="Outlet">
          <option value="all">All outlets</option>{DEMO_OUTLETS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="neu-input text-sm lg:w-auto lg:max-w-[220px]" aria-label="Status">
          <option value="all">All final reports</option>
        </select>
        <div className="flex gap-2 sm:col-span-2 lg:ml-auto">
          <button onClick={exportCsv} className="neu-btn flex flex-1 items-center justify-center gap-2 px-4 py-2 text-sm lg:flex-none"><Download className="h-4 w-4" />CSV</button>
          <button onClick={() => window.print()} className="neu-btn flex flex-1 items-center justify-center gap-2 px-4 py-2 text-sm lg:flex-none"><Printer className="h-4 w-4" />Print</button>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className={`neu overflow-x-auto p-5 xl:order-2 xl:col-span-2 ${sel ? "order-2" : ""}`}>
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="pb-2">Date</th><th>Outlet</th><th>Actual</th><th>Target</th><th>%</th><th>Submitted</th><th>Status</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} onClick={() => setSel(r)} className={`cursor-pointer border-t hover:bg-accent/40 ${sel?.id === r.id ? "bg-accent/50" : ""}`}>
                <td className="whitespace-nowrap py-2.5">{r.date}</td><td>{outletName(r.outletId)}</td>
                <td className="whitespace-nowrap font-mono">{formatRM(r.actual)}</td><td className="whitespace-nowrap font-mono">{formatRM(r.target)}</td>
                <td className="whitespace-nowrap font-mono">{formatPct(achievementPct(r.actual, r.target))}</td><td className="whitespace-nowrap text-xs">{r.submittedAt}</td>
                <td><StatusBadge status={r.status} /></td>
              </tr>))}</tbody>
          </table>
        </div>
        <div className={`no-print neu h-fit p-5 xl:order-1 ${sel ? "order-1" : "order-3"}`}>
          {!sel ? <p className="text-sm text-muted-foreground">Select a report to review.</p> : (
            <div className="space-y-3 text-sm">
              <h2 className="font-semibold">{outletName(sel.outletId)} · {sel.date}</h2>
              <StatusBadge status={sel.status} />
              <div className="neu-inset space-y-1.5 rounded-lg p-3 font-mono text-xs">
                <div>Actual: {formatRM(sel.actual)} / Target {formatRM(sel.target)}</div>
                <div>Customers: {sel.customers} · Buyers: {sel.buyers} · Staff: {sel.attendance}</div>
                {reportedSections(sel.sections).map((s) => <div key={s}>{s}: {formatRM(sel.sections[s] ?? 0)}</div>)}
              </div>
              {hasDiscrepancy(sel.sections, sel.actual) && <div className="rounded-lg bg-warning/15 p-2 text-xs text-warning">Section total does not match actual sales.</div>}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
