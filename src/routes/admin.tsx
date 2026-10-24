import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Overview } from "@/components/admin/Overview";
import { OrdersAdmin } from "@/components/admin/OrdersAdmin";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";
import { CategoriesAdmin } from "@/components/admin/CategoriesAdmin";
import { PricingAdmin } from "@/components/admin/PricingAdmin";
import { CustomersAdmin } from "@/components/admin/CustomersAdmin";
import { SettingsAdmin } from "@/components/admin/SettingsAdmin";

const tabs = [
  "overview",
  "orders",
  "products",
  "pricing",
  "categories",
  "customers",
  "settings",
] as const;
type Tab = (typeof tabs)[number];

export const Route = createFileRoute("/admin")({
  ssr: false,
  validateSearch: z.object({ tab: z.enum(tabs).optional() }),
  head: () => ({
    meta: [
      { title: "Admin — Cake & Talk" },
      { name: "description", content: "Cake & Talk store management." },
      { property: "og:title", content: "Admin — Cake & Talk" },
      { property: "og:description", content: "Store management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return setIsAdmin(null);
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data }) => setIsAdmin(!!data));
  }, [session]);

  if (session === undefined || (session && isAdmin === null))
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );
  if (!session) return <Login />;
  if (!isAdmin)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-3xl">No access</h1>
        <p className="text-muted-foreground">This account isn't an administrator.</p>
        <Button variant="outline" onClick={() => supabase.auth.signOut()}>
          Sign out
        </Button>
      </div>
    );
  return <Dashboard email={session.user.email ?? ""} />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError("Incorrect email or password.");
  }

  async function forgot() {
    setError(null);
    setInfo(null);
    if (!email) return setError("Enter your admin email first.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setBusy(false);
    if (error) setError("We couldn't send a reset email. Please try again.");
    else setInfo("Check your email for a secure password reset link.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/50 px-4">
      <form onSubmit={submit} className="w-full max-w-sm border bg-card p-8 shadow-soft">
        <p className="font-display text-xl uppercase tracking-[0.18em]">
          Cake <span className="text-accent">&amp;</span> Talk
        </p>
        <h1 className="mt-6 text-3xl">Admin sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Owner access only. New accounts are created safely in Supabase, not from this page.
        </p>
        <label className="mt-6 block text-sm font-medium" htmlFor="ae">
          Email
        </label>
        <Input
          id="ae"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 h-11"
        />
        <label className="mt-4 block text-sm font-medium" htmlFor="ap">
          Password
        </label>
        <Input
          id="ap"
          type="password"
          required
          minLength={8}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 h-11"
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {info && (
          <p role="status" className="mt-3 text-sm text-success">
            {info}
          </p>
        )}
        <Button type="submit" className="mt-6 w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Sign in
        </Button>
        <button
          type="button"
          className="mt-4 w-full text-sm underline underline-offset-4"
          onClick={forgot}
          disabled={busy}
        >
          Forgot password?
        </button>
      </form>
    </div>
  );
}

function Dashboard({ email }: { email: string }) {
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = (t: Tab) => navigate({ search: { tab: t } });

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <a href="/" className="font-display text-lg uppercase tracking-[0.18em]">
            Cake <span className="text-accent">&amp;</span> Talk{" "}
            <span className="ml-2 text-xs normal-case tracking-normal text-muted-foreground">
              Admin
            </span>
          </a>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{email}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await supabase.auth.signOut();
                toast.success("Signed out");
              }}
            >
              <LogOut /> Sign out
            </Button>
          </div>
        </div>
        <nav
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 md:px-6"
          aria-label="Admin sections"
        >
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => go(t)}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium capitalize ${tab === t ? "border-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              aria-current={tab === t ? "page" : undefined}
            >
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        {tab === "overview" && <Overview onOpenOrders={() => go("orders")} />}
        {tab === "orders" && <OrdersAdmin />}
        {tab === "products" && <ProductsAdmin />}
        {tab === "pricing" && <PricingAdmin />}
        {tab === "categories" && <CategoriesAdmin />}
        {tab === "customers" && <CustomersAdmin />}
        {tab === "settings" && <SettingsAdmin />}
      </main>
    </div>
  );
}
