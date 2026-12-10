import { useRef, useState } from "react";
import { Download, Upload, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemoSession } from "@/components/DemoSession";
import { DEMO_OUTLETS } from "@/lib/demo-data";
import { formatRM } from "@/lib/calculations";
import { TARGET_MONTHS, validateTargetRows, type TargetImportPreview } from "@/lib/target-import";
import { toast } from "sonner";

export function TargetImport() {
  const input = useRef<HTMLInputElement>(null);
  const { saveTargets } = useDemoSession();
  const [preview, setPreview] = useState<TargetImportPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [filename, setFilename] = useState("");
  const template = async () => {
    const XLSX = await import("xlsx");
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Outlet", ...TARGET_MONTHS], ...DEMO_OUTLETS.map((o) => [o.name, ...Array(12).fill("")])]), "Targets 2026");
    XLSX.writeFile(book, "MF-Target-Template-2026.xlsx");
  };
  const read = async (file: File) => {
    setPreview(null); setFilename(file.name);
    if (file.size > 5 * 1024 * 1024) { setPreview({ rows: [], errors: ["Choose a workbook smaller than 5 MB."] }); return; }
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheetName = book.SheetNames[0];
      const sheet = sheetName ? book.Sheets[sheetName] : undefined;
      if (!sheet) throw new Error("empty");
      setPreview(validateTargetRows(XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" }), DEMO_OUTLETS));
    } catch { setPreview({ rows: [], errors: ["Could not read this workbook. Download and use the target template."] }); }
    finally { setBusy(false); }
  };
  const apply = () => {
    if (!preview || preview.errors.length || !preview.rows.length) return;
    preview.rows.forEach((row) => saveTargets(row.outletId, row.months));
    toast.success(`${preview.rows.length} outlet target plans saved for this demo session.`);
    setPreview(null); setFilename("");
  };
  return <section className="mb-6 border-y py-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-semibold">Excel targets · 2026</h2><p className="mt-1 text-xs text-muted-foreground">Demo session only · monthly amounts in RM</p></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={template}><Download className="h-4 w-4" />Download template</Button>
        <Button disabled={busy} onClick={() => input.current?.click()}><Upload className="h-4 w-4" />{busy ? "Reading…" : "Import Excel"}</Button>
      </div>
    </div>
    <input ref={input} aria-label="Target workbook" type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void read(file); e.target.value = ""; }} />
    {preview && <div className="mt-4">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="min-w-0 break-all text-sm font-medium">Preview · {filename}</h3><Button variant="ghost" size="icon" aria-label="Cancel import" onClick={() => setPreview(null)}><X className="h-4 w-4" /></Button></div>
      {preview.errors.length > 0 && <ul role="alert" className="mb-3 space-y-1 text-sm text-destructive">{preview.errors.map((error) => <li key={error}>{error}</li>)}</ul>}
      {preview.rows.length > 0 && <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-xs"><thead><tr><th className="py-2 pr-4">Outlet</th>{TARGET_MONTHS.map((month) => <th key={month} className="pr-4">{month}</th>)}<th>Year total</th></tr></thead><tbody>{preview.rows.map((row) => <tr key={row.outletId} className="border-t"><td className="py-3 pr-4">{row.name}</td>{row.months.map((value, i) => <td key={i} className="pr-4 font-mono">{formatRM(value)}</td>)}<td className="font-mono">{formatRM(row.total)}</td></tr>)}</tbody></table></div>}
      <Button className="mt-3" disabled={preview.errors.length > 0 || preview.rows.length === 0} onClick={apply}><Check className="h-4 w-4" />Confirm import</Button>
    </div>}
  </section>;
}