import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { BarChart3, Calculator, ClipboardCheck, FilePlus2, LayoutDashboard, LogOut, Target, Menu, Store, X } from "lucide-react";
import { CompanyLogo } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { useDemoSession } from "@/components/DemoSession";

const NAV = [
  { to: "/dashboard", label: "Outlet Dashboard", icon: LayoutDashboard },
  { to: "/report", label: "Daily Report", icon: FilePlus2 },
  { to: "/performance", label: "Target Calculations", icon: Calculator },
  { to: "/hq", label: "HQ Dashboard", icon: BarChart3 },
  { to: "/targets", label: "Target Setting", icon: Target },
  { to: "/review", label: "Outlet Reports", icon: ClipboardCheck },
  { to: "/outlets", label: "Outlets", icon: Store },
] as const;

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { role, clearRole } = useDemoSession();
  const visibleNav = NAV.filter((item) => role === "hq" ? ["/hq", "/targets", "/review", "/outlets"].includes(item.to) : ["/dashboard", "/report", "/performance"].includes(item.to));
  const logout = () => { clearRole(); navigate({ to: "/" }); };
  const nav = (
    <nav className="flex flex-col gap-2">
      {visibleNav.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition hover:text-primary"
          activeProps={{ className: "neu-inset !text-primary" }}>
          <Icon className="h-4 w-4" /> {label}
        </Link>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen">
      <div className="no-print bg-accent px-4 py-1.5 text-center text-xs font-medium text-accent-foreground">
        Prototype — real outlet names from the supplied 2022 list; staff, sales and targets are demonstration data
      </div>
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-8 p-6 lg:flex">
          <Brand />
          {nav}
          <Button variant="ghost" onClick={logout} className="neu-btn mt-auto flex items-center gap-2 px-4 py-2.5 text-sm">
            <LogOut className="h-4 w-4" /> Log out
          </Button>
        </aside>
        {open && (
          <div className="no-print fixed inset-0 z-40 bg-foreground/20 lg:hidden" onClick={() => setOpen(false)}>
            <aside className="neu h-full w-72 rounded-none p-6" onClick={(e) => e.stopPropagation()}>
              <div className="mb-8 flex items-center justify-between"><Brand />
                <Button variant="ghost" size="icon" aria-label="Close menu" onClick={() => setOpen(false)} className="neu-btn p-2"><X className="h-4 w-4" /></Button>
              </div>
              {nav}
              <Button variant="ghost" onClick={logout} className="neu-btn mt-8 flex w-full items-center gap-2 px-4 py-2.5 text-sm"><LogOut className="h-4 w-4" /> Log out</Button>
            </aside>
          </div>
        )}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <header className="mb-6 flex items-center gap-3">
            <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)} className="no-print neu-btn shrink-0 p-2.5 lg:hidden"><Menu className="h-5 w-5" /></Button>
            <h1 className="min-w-0 truncate text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <CompanyLogo />
      <div className="leading-tight"><div className="font-bold">MF Mart</div><div className="text-xs text-muted-foreground">Daily Sales</div></div>
    </div>
  );
}

export function StatCard({ label, value, sub, progress }: { label: string; value: string; sub?: string; progress?: number | null }) {
  return (
    <div className="neu p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 font-mono text-xl font-semibold sm:text-2xl">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
      {progress !== undefined && progress !== null && (
        <div className="neu-inset mt-3 h-2 overflow-hidden rounded-full">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
    </div>
  );
}

const STATUS_CLS: Record<string, string> = {
  Draft: "bg-muted text-muted-foreground",
  Open: "bg-info/15 text-info",
  Final: "bg-success/15 text-success",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLS[status]}`}>{status === "Open" ? "Open · amendable" : status === "Final" ? "Final · sent to HQ" : status}</span>;
}
