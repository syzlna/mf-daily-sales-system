// Real MF Mart shop identities from ALL_SHOP_INFO_2022.xls; people, targets and sales are fictional demo data.
import { submittedStatus, type ReportStatus, type SectionSales } from "./calculations";

export type Outlet = { id: string; code: string; name: string; group: string; location: string; staff: string; active: boolean; dailyTarget: number; monthlyTarget: number };
export type Report = {
  id: string; outletId: string; date: string; target: number; actual: number;
  customers: number; buyers: number; attendance: number;
  sections: SectionSales; status: ReportStatus;
  submittedAt?: string | undefined;
};

export const DEMO_OUTLETS: Outlet[] = [
  { id: "o1", code: "1", name: "MF Mart Nibong Tebal", group: "MF Mart", location: "Nibong Tebal, Penang", staff: "Demo Staff 1", active: true, dailyTarget: 6000, monthlyTarget: 180000 },
  { id: "o2", code: "2", name: "MF Mart Kulim", group: "MF Mart", location: "Kulim, Kedah", staff: "Demo Staff 2", active: true, dailyTarget: 4500, monthlyTarget: 135000 },
  { id: "o3", code: "3", name: "MF Mart Kamunting", group: "MF Mart", location: "Taiping, Perak", staff: "Demo Staff 3", active: true, dailyTarget: 5000, monthlyTarget: 150000 },
  { id: "o4", code: "4", name: "Doubt BJ", group: "Doubt", location: "Bukit Jambul, Penang", staff: "Demo Staff 4", active: true, dailyTarget: 3000, monthlyTarget: 90000 },
  { id: "o5", code: "5", name: "Doubt Prai", group: "Doubt", location: "Prai, Penang", staff: "Demo Staff 5", active: true, dailyTarget: 2500, monthlyTarget: 75000 },
  { id: "o6", code: "6", name: "Fujiyama Ipoh", group: "Fujiyama", location: "Ipoh, Perak", staff: "Demo Staff 6", active: true, dailyTarget: 3500, monthlyTarget: 105000 },
  { id: "o7", code: "7", name: "DBT Alor Setar", group: "DBT", location: "Alor Setar, Kedah", staff: "Demo Staff 7", active: true, dailyTarget: 2800, monthlyTarget: 84000 },
  { id: "o8", code: "8", name: "Stomp BJ", group: "Stomp", location: "Bukit Jambul, Penang", staff: "Demo Staff 8", active: true, dailyTarget: 2200, monthlyTarget: 66000 },
  { id: "o9", code: "9", name: "Stomp Prai", group: "Stomp", location: "Prai, Penang", staff: "Demo Staff 9", active: true, dailyTarget: 2000, monthlyTarget: 60000 },
];

/** Business groups in display order, derived from the outlet list. */
export const OUTLET_GROUPS: string[] = [...new Set(DEMO_OUTLETS.map((o) => o.group))];

// Deterministic pseudo-random so SSR and browser render the same numbers.
function rand(seed: number) { const x = Math.sin(seed) * 10000; return x - Math.floor(x); }

export const DEMO_MONTH = "2026-10";
const DAYS = 21;
/** Fixed demo clock: evening of the latest demo day, so that day's reports are still amendable. */
export const DEMO_NOW = "2026-10-21T21:30";

export const DEMO_REPORTS: Report[] = DEMO_OUTLETS.filter((o) => o.active).flatMap((o, oi) =>
  Array.from({ length: DAYS }, (_, d) => {
    const day = d + 1;
    if (oi === 2 && day === DAYS) return null; // Third demo outlet missing latest report
    const seed = oi * 100 + day;
    const actual = Math.round(o.dailyTarget * (0.7 + rand(seed) * 0.55));
    const mart = Math.round(actual * 0.55), jeans = Math.round(actual * 0.25), bev = Math.round(actual * 0.15);
    const eco = actual - mart - jeans - bev + (oi === 1 && day === DAYS ? 120 : 0);
    const buyers = Math.round(actual / (28 + rand(seed + 7) * 15));
    const status: ReportStatus = submittedStatus(`${DEMO_MONTH}-${String(day).padStart(2, "0")}`, DEMO_NOW);
    const date = `${DEMO_MONTH}-${String(day).padStart(2, "0")}`;
    return {
      id: `${o.id}-${day}`, outletId: o.id, date, target: o.dailyTarget, actual,
      customers: Math.round(buyers * (1.3 + rand(seed + 3) * 0.5)), buyers, attendance: 3 + (seed % 3),
      sections: { "MF Mart": mart, "MF Jeans": jeans, Beverage: bev, "Eco Bag": eco },
      status, submittedAt: `${date} 21:${String(10 + (seed % 40)).padStart(2, "0")}`,
    } satisfies Report;
  }).filter(Boolean) as Report[],
);

export const outletName = (id: string) => DEMO_OUTLETS.find((o) => o.id === id)?.name ?? id;
export const DEMO_TODAY = `${DEMO_MONTH}-${String(DAYS).padStart(2, "0")}`;
