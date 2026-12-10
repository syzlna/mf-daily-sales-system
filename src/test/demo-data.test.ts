import { expect, it } from "vitest";
import { DEMO_OUTLETS, DEMO_REPORTS, OUTLET_GROUPS } from "@/lib/demo-data";

it("lists the demo outlets under their business groups", () => {
  expect(OUTLET_GROUPS).toEqual(["MF Mart", "Doubt", "Fujiyama", "DBT", "Stomp"]);
  expect(DEMO_OUTLETS.map((o) => o.name)).toEqual([
    "MF Mart Nibong Tebal", "MF Mart Kulim", "MF Mart Kamunting",
    "Doubt BJ", "Doubt Prai", "Fujiyama Ipoh", "DBT Alor Setar",
    "Stomp BJ", "Stomp Prai",
  ]);
  expect(DEMO_OUTLETS.every((o) => OUTLET_GROUPS.includes(o.group))).toBe(true);
  expect(DEMO_REPORTS.every((r) => DEMO_OUTLETS.some((o) => o.id === r.outletId))).toBe(true);
});

it("keeps the three original MF Mart shops and their fictional sales plans", () => {
  const mf = DEMO_OUTLETS.filter((o) => o.group === "MF Mart");
  expect(mf.map((o) => o.name)).toEqual(["MF Mart Nibong Tebal", "MF Mart Kulim", "MF Mart Kamunting"]);
  expect(mf.map((o) => o.dailyTarget)).toEqual([6000, 4500, 5000]);
});
