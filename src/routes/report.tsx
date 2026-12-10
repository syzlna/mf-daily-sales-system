import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  SECTIONS, achievementPct, amendDeadline, avgSpend, dailyVariance, dayOfWeek, formatPct, formatRM,
  hasDiscrepancy, monthToDate, remainingTarget, sectionTotal, submittedStatus, whatsappSummary, type Section,
  reportedSections, selectedSectionSales, sectionInputErrors,
} from "@/lib/calculations";
import { DEMO_NOW, DEMO_OUTLETS, DEMO_REPORTS, DEMO_TODAY } from "@/lib/demo-data";

export const Route = createFileRoute("/report")({
  head: () => ({ meta: [
    { title: "Daily Sales Report — MF Mart" },
    { name: "description", content: "Submit the standardised daily sales report for your outlet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "Daily Sales Report — MF Mart" },
    { property: "og:description", content: "Standardised outlet daily sales form with automatic calculations." },
  ] }),
  component: ReportForm,
});

const empty = Object.fromEntries(SECTIONS.map((s) => [s, ""])) as Record<Section, string>;

function ReportForm() {
  const outlet = DEMO_OUTLETS[0];
  const existingFor = (d: string) => DEMO_REPORTS.find((r) => r.outletId === outlet?.id && r.date === d);
  const fill = (d: string) => {
    const r = existingFor(d);
    return {
      f: r ? { attendance: String(r.attendance), actual: String(r.actual), customers: String(r.customers), buyers: String(r.buyers) } : { attendance: "", actual: "", customers: "", buyers: "" },
      sec: r ? Object.fromEntries(SECTIONS.map((s) => [s, r.sections[s] === undefined ? "" : String(r.sections[s])])) as Record<Section, string> : empty,
      selected: r ? reportedSections(r.sections) : [],
    };
  };
  const [date, setDateRaw] = useState(DEMO_TODAY);
  const [f, setF] = useState(() => fill(DEMO_TODAY).f);
  const [sec, setSec] = useState(() => fill(DEMO_TODAY).sec);
  const [selected, setSelected] = useState<Section[]>(() => fill(DEMO_TODAY).selected);
  const setDate = (d: string) => { setDateRaw(d); const next = fill(d); setF(next.f); setSec(next.sec); setSelected(next.selected); setErrors([]); setMsg(""); };
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const n = (v: string) => Number(v) || 0;
  const secNum = useMemo(() => selectedSectionSales(selected, sec), [selected, sec]);
  if (!outlet) return null;
  const actual = n(f.actual);
  const mtd = monthToDate(DEMO_REPORTS.filter((r) => r.date !== date && r.date <= date), outlet.id, date.slice(0, 7)) + actual;
  const variance = dailyVariance(outlet.dailyTarget, actual);
  const existing = existingFor(date);
  const locked = !!date && submittedStatus(date, DEMO_NOW) === "Final" && date <= DEMO_TODAY;
  const deadline = date ? amendDeadline(date).replace("T", " ") : "";
  const discrepancy = f.actual !== "" && hasDiscrepancy(secNum, actual);

  const validate = () => {
    const e: string[] = [];
    if (!date) e.push("Report date is required.");
    if (locked) e.push(`This report was finalised at ${deadline} and sent to HQ; it can no longer be amended.`);
    for (const [k, label] of [["attendance", "Staff On Duty (Count)"], ["actual", "Actual sales"], ["customers", "Customer count"], ["buyers", "Buying customers"]] as const) {
      if (f[k] === "") e.push(`${label} is required.`);
      else if (Number(f[k]) < 0 || isNaN(Number(f[k]))) e.push(`${label} must be a non-negative number.`);
    }
    if (["attendance", "customers", "buyers"].some((k) => f[k as keyof typeof f] && !Number.isInteger(Number(f[k as keyof typeof f])))) e.push("Counts must be whole numbers.");
    if (n(f.buyers) > n(f.customers)) e.push("Buying customers cannot exceed customer count.");
    e.push(...sectionInputErrors(selected, sec));
    return e;
  };

  const save = (submit: boolean) => {
    const e = submit ? validate() : [];
    setErrors(e);
    if (e.length) return setMsg("");
    const note = `You can still amend it until ${deadline}; the latest version then goes to HQ automatically (demo, not saved).`;
    setMsg(submit ? `${existing ? "Amendment saved." : "Report submitted."} ${discrepancy ? "Section total differs from actual sales — please check before the deadline. " : ""}${note}` : "Draft saved (demo, not saved).");
  };

  const summary = whatsappSummary({ date, outletName: outlet.name, target: outlet.dailyTarget, actual, customers: n(f.customers), buyers: n(f.buyers), sections: secNum });

  return (
    <AppShell title="Daily Sales Report">
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className={`rounded-xl p-4 text-sm ${locked ? "bg-muted text-muted-foreground" : "bg-info/10 text-info"}`}>
            {locked ? `Final — this report was locked at ${deadline} and is now visible to HQ.` : existing ? `Amending today's submitted report. Changes allowed until ${deadline}; after that the latest version is sent to HQ.` : `No approval needed. After submitting you can amend until ${deadline}; the final version then goes to HQ.`}
          </div>
          <section className="neu p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">Report information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Report date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="neu-input" /></Field>
              <Field label="Day"><div className="neu-input text-muted-foreground">{dayOfWeek(date) || "—"}</div></Field>
              <Field label="Outlet"><div className="neu-input text-muted-foreground">{outlet.name}</div></Field>
              <Field label="HQ daily target (RM)"><input aria-label="HQ daily target (RM)" readOnly value={outlet.dailyTarget.toFixed(2)} className="neu-input font-mono text-muted-foreground" /></Field>
              <Num label="Staff On Duty (Count)" v={f.attendance} on={(v) => setF({ ...f, attendance: v })} />
              <Num label="Actual total daily sales (RM)" v={f.actual} on={(v) => setF({ ...f, actual: v })} step="0.01" />
              <Num label="Customer count (entered)" v={f.customers} on={(v) => setF({ ...f, customers: v })} />
              <Num label="Buying customer count" v={f.buyers} on={(v) => setF({ ...f, buyers: v })} />
            </div>
          </section>
          <section className="neu p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">Section sales</h2>
            <div className="mb-5 flex flex-wrap gap-3" role="group" aria-label="Sales sections">
              {SECTIONS.map((s) => <label key={s} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${selected.includes(s) ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground"}`}>
                <Checkbox aria-label={s} checked={selected.includes(s)} disabled={locked} onCheckedChange={(checked) => {
                  setSelected((previous) => checked === true ? SECTIONS.filter((section) => section === s || previous.includes(section)) : previous.filter((section) => section !== s));
                  setErrors([]); setMsg("");
                }} />{s}
              </label>)}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {selected.map((s) => <Num key={s} label={`${s} (RM)`} v={sec[s]} on={(v) => { setSec({ ...sec, [s]: v }); setMsg(""); }} step="0.01" disabled={locked} required />)}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>Section total: <b className="font-mono">{formatRM(sectionTotal(secNum))}</b></span>
              {discrepancy && <span className="flex items-center gap-1.5 text-warning"><AlertTriangle className="h-4 w-4" /> Differs from actual sales by {formatRM(Math.abs(sectionTotal(secNum) - actual))}</span>}
            </div>
          </section>
          {errors.length > 0 && <ul role="alert" className="space-y-1 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{errors.map((e) => <li key={e}>• {e}</li>)}</ul>}
          {msg && <div className="flex items-center gap-2 rounded-xl bg-success/15 p-4 text-sm text-success"><Check className="h-4 w-4" />{msg}</div>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="ghost" onClick={() => save(false)} className="neu-btn h-auto flex-1 py-3 font-semibold">Save as draft</Button>
            <Button onClick={() => save(true)} className="neu-btn-primary h-auto flex-1 py-3 font-semibold">{existing ? "Save amendment" : "Submit report"}</Button>
          </div>
        </div>
        <aside className="space-y-6">
          <section className="neu p-5">
            <h2 className="mb-4 font-semibold">Calculated</h2>
            <dl className="space-y-3 text-sm">
              <Row k="HQ target variance (N/T)" v={<span className={variance > 0 ? "text-destructive" : "text-success"}>{formatRM(variance)}</span>} />
              <Row k="HQ target achievement" v={formatPct(achievementPct(actual, outlet.dailyTarget))} />
              <Row k="Avg spend / buyer" v={(() => { const a = avgSpend(actual, n(f.buyers)); return a === null ? "—" : formatRM(a); })()} />
              <Row k="Monthly target" v={formatRM(outlet.monthlyTarget)} />
              <Row k="Month-to-date" v={formatRM(mtd)} />
              <Row k="Monthly achievement" v={formatPct(achievementPct(mtd, outlet.monthlyTarget))} />
              <Row k="Remaining" v={formatRM(remainingTarget(outlet.monthlyTarget, mtd))} />
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Positive variance = below target; negative = target exceeded.</p>
          </section>
          <section className="neu p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">WhatsApp summary</h2>
              <Button variant="ghost" onClick={() => { navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="neu-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy"}</Button>
            </div>
            <pre className="neu-inset whitespace-pre-wrap rounded-lg p-3 font-mono text-xs leading-relaxed">{summary}</pre>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium"><span className="mb-2 block">{label}</span>{children}</label>;
}
function Num({ label, v, on, step = "1", disabled = false, required = false }: { label: string; v: string; on: (v: string) => void; step?: string; disabled?: boolean; required?: boolean }) {
  return <Field label={label}><input type="number" inputMode="decimal" min="0" step={step} value={v} disabled={disabled} required={required} onChange={(e) => on(e.target.value)} className="neu-input font-mono" /></Field>;
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-mono font-medium">{v}</dd></div>;
}
