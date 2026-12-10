import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useDemoSession } from "@/components/DemoSession";
import { Button } from "@/components/ui/button";
import { TargetImport } from "@/components/TargetImport";
import { achievementPct, formatPct, formatRM } from "@/lib/calculations";
import { DEMO_MONTH, DEMO_OUTLETS, DEMO_REPORTS, DEMO_TODAY } from "@/lib/demo-data";
import { demoDailyPlan, splitYearly, targetEntryError, targetOverview, yearOverview } from "@/lib/target-planning";

export const Route = createFileRoute("/targets")({
  head: () => ({ meta: [
    { title: "Target Setting — MF Mart HQ" },
    { name: "description", content: "HQ sets yearly, monthly and daily sales targets for every outlet and tracks achievement." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "Target Setting — MF Mart HQ" },
    { property: "og:description", content: "Set outlet targets and compare achievement across outlets." },
  ] }),
  component: Targets,
});

const YEAR = DEMO_MONTH.slice(0, 4);
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, i, 1)).toLocaleDateString("en-MY", { month: "short", timeZone: "UTC" }));

function Targets() {
  const { targets, saveTargets } = useDemoSession();
  const outlets = DEMO_OUTLETS.filter((o) => o.active);
  const [outletId, setOutletId] = useState(outlets[0]?.id ?? "");
  const [draft, setDraft] = useState<string[]>([]);
  const [yearly, setYearly] = useState("");
  const [previewMonth, setPreviewMonth] = useState(Number(DEMO_MONTH.slice(5)) - 1);
  const saved = targets[outletId] ?? [];
  useEffect(() => { setDraft(saved.map(String)); }, [outletId, targets]);

  const errors = draft.map(targetEntryError);
  const draftNums = draft.map(Number);
  const draftTotal = errors.some(Boolean) ? null : draftNums.reduce((a, b) => a + b, 0);
  const applyYearly = () => {
    const err = targetEntryError(yearly);
    if (err) { toast.error(err); return; }
    setDraft(splitYearly(Number(yearly)).map(String));
  };
  const save = () => {
    if (errors.some(Boolean)) { toast.error("Fix the highlighted months first."); return; }
    saveTargets(outletId, draftNums);
    toast.success("Targets saved for this demo session.");
  };
  const monthKey = `${YEAR}-${String(previewMonth + 1).padStart(2, "0")}`;
  const plan = demoDailyPlan(monthKey, draftNums[previewMonth] || 0);

  return (
    <AppShell title="Target Setting">
      <p className="mb-5 text-sm text-muted-foreground">Demo only: targets are kept in this browser tab and reset when it closes.</p>
      <TargetImport />

      <section className="neu mb-6 p-5">
        <h2 className="mb-4 font-semibold">Achievement across outlets · {MONTHS[Number(DEMO_MONTH.slice(5)) - 1]} {YEAR}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground"><tr>
              <th className="py-2 pr-4">Outlet</th><th className="pr-4">Monthly target</th><th className="pr-4">Month-to-date</th><th className="pr-4">Achievement</th><th className="pr-4">Need / day</th><th className="pr-4">Yearly target</th><th>Yearly achievement</th>
            </tr></thead>
            <tbody>{outlets.map((o) => {
              const m = targets[o.id] ?? [];
              const mo = targetOverview(DEMO_REPORTS, o.id, DEMO_MONTH, DEMO_TODAY, m[Number(DEMO_MONTH.slice(5)) - 1] ?? 0);
              const yr = yearOverview(DEMO_REPORTS, o.id, YEAR, DEMO_TODAY, m);
              return <tr key={o.id} className="border-t whitespace-nowrap font-mono">
                <td className="py-2 pr-4 font-sans">{o.name}</td>
                <td className="pr-4">{formatRM(m[Number(DEMO_MONTH.slice(5)) - 1] ?? 0)}</td>
                <td className="pr-4">{formatRM(mo.actual)}</td>
                <td className="pr-4">{formatPct(mo.achievement)}</td>
                <td className="pr-4">{mo.requiredPerDay === null ? "—" : formatRM(mo.requiredPerDay)}</td>
                <td className="pr-4">{formatRM(yr.target)}</td>
                <td>{formatPct(achievementPct(yr.actual, yr.target))}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="neu p-5">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="text-xs font-medium text-muted-foreground">Outlet
              <select aria-label="Outlet" value={outletId} onChange={(e) => setOutletId(e.target.value)} className="neu-input mt-2 block text-sm text-foreground">
                {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">Yearly target {YEAR} (RM)
              <input aria-label="Yearly target" inputMode="decimal" value={yearly} onChange={(e) => setYearly(e.target.value)} className="neu-input mt-2 block w-44 text-sm text-foreground" />
            </label>
            <Button variant="ghost" onClick={applyYearly} className="neu-btn px-4">Split into 12 months</Button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {MONTHS.map((name, i) => (
              <label key={name} className="text-xs font-medium text-muted-foreground">{name} (RM)
                <input aria-label={`${name} target`} inputMode="decimal" value={draft[i] ?? ""} onChange={(e) => setDraft((d) => d.map((v, j) => j === i ? e.target.value : v))}
                  onFocus={() => setPreviewMonth(i)} className={`neu-input mt-1 block w-full font-mono text-sm text-foreground ${errors[i] ? "ring-2 ring-destructive" : ""}`} />
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">Year total: <span className="font-mono font-semibold">{draftTotal === null ? "—" : formatRM(draftTotal)}</span></div>
            <Button onClick={save}>Save targets</Button>
          </div>
        </section>

        <section className="neu p-5">
          <h2 className="mb-1 font-semibold">Daily targets · {MONTHS[previewMonth]} {YEAR}</h2>
          <p className="mb-3 text-xs text-muted-foreground">Automatically derived from the monthly target (weekends weighted 1.5×). Click a month to preview.</p>
          <ul className="max-h-96 space-y-1 overflow-y-auto text-sm">
            {plan.map((d) => <li key={d.date} className="flex justify-between font-mono"><span className={d.weekend ? "text-primary" : ""}>{d.date.slice(5)}{d.weekend ? " (wknd)" : ""}</span><span>{formatRM(d.target)}</span></li>)}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
