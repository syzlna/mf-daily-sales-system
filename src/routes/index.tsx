import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Mail } from "lucide-react";
import { CompanyLogo } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { useDemoSession } from "@/components/DemoSession";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — MF Mart Daily Sales Reporting" },
      { name: "description", content: "Sign in to submit and review MF Mart daily outlet sales reports." },
      { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: "MF Mart Daily Sales Reporting" },
      { property: "og:description", content: "Centralised daily sales reporting for MF Mart outlets and HQ." },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { selectRole } = useDemoSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [role, setRole] = useState<"staff" | "hq">("staff");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    selectRole(role);
    navigate({ to: role === "staff" ? "/dashboard" : "/hq" });
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="neu w-full max-w-md p-8 sm:p-10">
        <CompanyLogo large />
        <h1 className="text-center text-2xl font-bold">MF Mart Daily Sales</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">Marvellous Frontier Sdn. Bhd.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm font-medium">Email
            <div className="relative mt-2"><Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="neu-input pl-10" placeholder="you@example.com" /></div>
          </label>
          <label className="block text-sm font-medium">Password
            <div className="relative mt-2"><Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="neu-input pl-10" /></div>
          </label>
          <div>
            <div className="mb-2 text-xs text-muted-foreground">Prototype preview as:</div>
            <div className="neu-inset grid grid-cols-2 gap-1 rounded-lg p-1 text-sm">
              {(["staff", "hq"] as const).map((r) => (
                <Button variant="ghost" type="button" key={r} onClick={() => setRole(r)}
                  className={`rounded-md py-2 font-medium ${role === r ? "neu-sm text-primary" : "text-muted-foreground"}`}>
                  {r === "staff" ? "Outlet Staff" : "HQ Manager"}
                </Button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="neu-btn-primary h-auto w-full py-3 font-semibold">Sign in</Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">Demo prototype — real accounts are added in stage 2.</p>
      </div>
    </div>
  );
}
