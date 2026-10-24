import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/reset-password")({
  ssr: false,
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setReady(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The passwords do not match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error)
      setError("This reset link is invalid or expired. Request a new one from the sign-in page.");
    else {
      setMessage("Password updated. You can now sign in.");
      setTimeout(() => navigate({ to: "/admin" }), 800);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/50 px-4">
      <form onSubmit={submit} className="w-full max-w-sm border bg-card p-8 shadow-soft">
        <p className="font-display text-xl uppercase tracking-[0.18em]">
          Cake <span className="text-accent">&amp;</span> Talk
        </p>
        <h1 className="mt-6 text-3xl">Set a new password</h1>
        {!ready && (
          <p className="mt-3 text-sm text-muted-foreground">
            Open this page from the password reset email.
          </p>
        )}
        <label className="mt-6 block text-sm font-medium" htmlFor="np">
          New password
        </label>
        <Input
          id="np"
          type="password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 h-11"
        />
        <label className="mt-4 block text-sm font-medium" htmlFor="cp">
          Confirm password
        </label>
        <Input
          id="cp"
          type="password"
          minLength={8}
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="mt-1.5 h-11"
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-3 text-sm text-success">
            {message}
          </p>
        )}
        <Button type="submit" className="mt-6 w-full" disabled={busy || !ready}>
          {busy && <Loader2 className="animate-spin" />} Update password
        </Button>
        <Link to="/admin" className="mt-4 block text-center text-sm underline">
          Back to sign in
        </Link>
      </form>
    </div>
  );
}
