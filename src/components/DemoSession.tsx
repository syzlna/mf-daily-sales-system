import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEMO_OUTLETS } from "@/lib/demo-data";

type DemoRole = "staff" | "hq";
/** outletId -> 12 monthly targets (demo year). Presentation only, kept for this browser tab. */
export type TargetMap = Record<string, number[]>;
const defaultTargets = (): TargetMap => Object.fromEntries(DEMO_OUTLETS.map((o) => [o.id, Array.from({ length: 12 }, () => o.monthlyTarget)]));

type Ctx = { role: DemoRole; selectRole: (role: DemoRole) => void; clearRole: () => void; targets: TargetMap; saveTargets: (outletId: string, months: number[]) => void };
const DemoSessionContext = createContext<Ctx>({ role: "staff", selectRole: () => {}, clearRole: () => {}, targets: defaultTargets(), saveTargets: () => {} });

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<DemoRole>("staff");
  const [targets, setTargets] = useState<TargetMap>(defaultTargets);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("mf-demo-role") === "hq") setRole("hq");
      const saved = sessionStorage.getItem("mf-demo-targets");
      if (saved) setTargets({ ...defaultTargets(), ...JSON.parse(saved) });
    } catch { /* Preview still works without browser storage. */ }
  }, []);
  const selectRole = (next: DemoRole) => {
    setRole(next);
    try { sessionStorage.setItem("mf-demo-role", next); } catch { /* In-memory fallback. */ }
  };
  const clearRole = () => {
    setRole("staff");
    try { sessionStorage.removeItem("mf-demo-role"); } catch { /* In-memory fallback. */ }
  };
  const saveTargets = (outletId: string, months: number[]) => {
    setTargets((prev) => {
      const next = { ...prev, [outletId]: months };
      try { sessionStorage.setItem("mf-demo-targets", JSON.stringify(next)); } catch { /* In-memory fallback. */ }
      return next;
    });
  };
  return <DemoSessionContext.Provider value={{ role, selectRole, clearRole, targets, saveTargets }}>{children}</DemoSessionContext.Provider>;
}

export const useDemoSession = () => useContext(DemoSessionContext);
