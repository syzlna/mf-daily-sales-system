export function TargetPeriod({ month, asOf, onMonth, onAsOf }: { month: string; asOf: string; onMonth: (value: string) => void; onAsOf: (value: string) => void }) {
  return <div className="mb-6 flex flex-wrap gap-4 border-b pb-5">
    <label className="min-w-0 text-xs font-medium text-muted-foreground">Month<input aria-label="Target month" type="month" value={month} onChange={(e) => { if (e.target.value) onMonth(e.target.value); }} className="neu-input mt-2 text-sm text-foreground" /></label>
    <label className="min-w-0 text-xs font-medium text-muted-foreground">Sales recorded through<input aria-label="Sales recorded through" type="date" value={asOf} onChange={(e) => { if (e.target.value) onAsOf(e.target.value); }} className="neu-input mt-2 text-sm text-foreground" /></label>
  </div>;
}