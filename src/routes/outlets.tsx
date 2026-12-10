import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { formatRM } from "@/lib/calculations";
import { DEMO_OUTLETS } from "@/lib/demo-data";

export const Route = createFileRoute("/outlets")({
  head: () => ({ meta: [
    { title: "Outlets — MF Mart" },
    { name: "description", content: "Outlet records, assigned staff and configured sales targets." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "Outlets — MF Mart" },
    { property: "og:description", content: "Manage MF Mart outlet records and targets." },
  ] }),
  component: Outlets,
});

function Outlets() {
  return (
    <AppShell title="Outlets">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {DEMO_OUTLETS.map((o) => (
          <div key={o.id} className="neu p-5">
            <div className="flex items-start justify-between gap-2">
              <div><div className="font-mono text-xs text-muted-foreground">{o.code}</div><h2 className="font-semibold">{o.name}</h2></div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${o.active ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{o.active ? "Active" : "Inactive"}</span>
            </div>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Location</dt><dd>{o.location}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Staff</dt><dd>{o.staff}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Daily target</dt><dd className="font-mono">{formatRM(o.dailyTarget)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Monthly target</dt><dd className="font-mono">{formatRM(o.monthlyTarget)}</dd></div>
            </dl>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
