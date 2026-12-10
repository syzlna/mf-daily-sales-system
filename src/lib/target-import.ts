export const TARGET_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export type ImportOutlet = { id: string; code: string; name: string };
export type TargetImportRow = { outletId: string; name: string; months: number[]; total: number };
export type TargetImportPreview = { rows: TargetImportRow[]; errors: string[] };

/** Only accepts an explicit 12-month target table, never guesses unrelated workbook values. */
export function validateTargetRows(table: unknown[][], outlets: ImportOutlet[]): TargetImportPreview {
  const clean = (value: unknown) => String(value ?? "").trim().toLowerCase();
  const headerIndex = table.findIndex((row) => clean(row[0]) === "outlet" && TARGET_MONTHS.every((month, i) => clean(row[i + 1]) === clean(month)));
  if (headerIndex < 0) return { rows: [], errors: ["Use the target template: Outlet followed by Jan through Dec."] };
  const rows: TargetImportRow[] = [], errors: string[] = [], seen = new Set<string>();
  table.slice(headerIndex + 1).forEach((row, index) => {
    if (row.every((cell) => clean(cell) === "")) return;
    const line = headerIndex + index + 2;
    const outlet = outlets.find((o) => [o.code, o.name].some((v) => clean(v) === clean(row[0])));
    if (!outlet) { errors.push(`Row ${line}: outlet does not match a demo outlet name or code.`); return; }
    if (seen.has(outlet.id)) { errors.push(`Row ${line}: duplicate outlet.`); return; }
    seen.add(outlet.id);
    const months = TARGET_MONTHS.map((_, i) => {
      const cell = row[i + 1];
      if (typeof cell !== "number" && typeof cell !== "string") return NaN;
      const text = String(cell).trim().replace(/,/g, "");
      if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
      const value = Number(text);
      return Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER / 100 ? value : NaN;
    });
    if (months.some((value) => !Number.isFinite(value))) { errors.push(`Row ${line}: enter a non-negative RM amount (up to two decimals) for every month.`); return; }
    rows.push({ outletId: outlet.id, name: outlet.name, months, total: months.reduce((a, b) => a + b, 0) });
  });
  if (rows.length === 0 && errors.length === 0) errors.push("No target rows found.");
  return { rows, errors };
}