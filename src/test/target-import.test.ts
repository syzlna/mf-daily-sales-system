import { describe, expect, it } from "vitest";
import { TARGET_MONTHS, validateTargetRows } from "@/lib/target-import";

const outlets = [{ id: "o1", code: "MF-NT", name: "MF Mart Nibong Tebal" }];
const header = ["Outlet", ...TARGET_MONTHS];
const row = ["MF-NT", ...Array.from({ length: 12 }, () => 100000)];
describe("Excel monthly target import", () => {
  it("imports 12 monthly amounts and accumulates the yearly target", () => {
    const result = validateTargetRows([header, row], outlets);
    expect(result.errors).toEqual([]);
    expect(result.rows[0]?.months).toEqual(Array(12).fill(100000));
    expect(result.rows[0]?.total).toBe(1200000);
  });
  it("rejects unknown outlets", () => {
    expect(validateTargetRows([header, ["Other", ...row.slice(1)]], outlets).errors).toHaveLength(1);
  });
  it("rejects duplicate outlet targets", () => {
    expect(validateTargetRows([header, row, row], outlets).errors).toHaveLength(1);
  });
  it("rejects missing or negative monthly targets", () => {
    expect(validateTargetRows([header, ["MF-NT", -1, ...row.slice(2)]], outlets).rows).toHaveLength(0);
    expect(validateTargetRows([header, ["MF-NT", "", ...row.slice(2)]], outlets).rows).toHaveLength(0);
  });
  it("rejects unrelated spreadsheets rather than guessing values", () => {
    expect(validateTargetRows([["Shop", "Address"], ["MF-NT", "Town"]], outlets).errors).toHaveLength(1);
  });
});