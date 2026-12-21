import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/studio/logo";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password | S001 – AI Film Factory" },
      { name: "description", content: "Choose a new password for your S001 AI Film Factory account." },
      { property: "og:title", content: "Set a new password | S001 – AI Film Factory" },
      { property: "og:description", content: "Choose a new password for your studio account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The emailed link carries type=recovery; the client turns it into a short recovery session.
  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery") || window.location.search.includes("type=recovery");
    let tries = 0;
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) return setState("ready");
      tries += 1;
      if (isRecovery && tries < 10) timer = window.setTimeout(() => void check(), 400);
      else setState("invalid");
    };
    let timer = window.setTimeout(() => void check(), 100);
    return () => window.clearTimeout(timer);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message);
    toast.success("Password updated");
    void navigate({ to: "/overview", replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="panel w-full max-w-sm p-7">
        <div className="flex items-center gap-2.5">
          <Logo className="size-7" />
          <span className="font-display text-sm font-semibold">S001 · AI Film Factory</span>
        </div>
        <h1 className="mt-6 text-xl font-semibold">Set a new password</h1>
        {state === "checking" ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking your reset link…</p>
        ) : state === "invalid" ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">This reset link is invalid or has expired. Request a new one from the sign-in page.</p>
            <Button asChild variant="outline" className="mt-5 w-full"><Link to="/auth">Back to sign in</Link></Button>
          </>
        ) : (
          <form onSubmit={(e) => void submit(e)} noValidate className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm password</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" maxLength={128} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              Update password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
