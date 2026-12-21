import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/studio/logo";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import cover from "@/assets/demo/loc-apartment.jpg.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in | S001 – AI Film Factory" },
      { name: "description", content: "Sign in or create an account to open your S001 AI Film Factory studio." },
      { property: "og:title", content: "Sign in | S001 – AI Film Factory" },
      { property: "og:description", content: "Sign in to your film production control center." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState<"confirm" | "reset" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Someone who is already signed in goes straight to the studio.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/overview", replace: true });
    });
  }, [navigate]);

  const oauth = async (provider: "google" | "lovable") => {
    setBusy(provider);
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.redirected) return;
    setBusy(null);
    if (result.error) {
      setError(result.error.message || "Sign-in did not complete. Please try again.");
      return;
    }
    void navigate({ to: "/overview", replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const mail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter a valid email address.");
    if (mode !== "forgot" && password.length < 8) return setError("Password must be at least 8 characters.");
    if (mode === "signup" && name.trim().length === 0) return setError("Enter your name.");
    setBusy("email");
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (err) throw err;
        void navigate({ to: "/overview", replace: true });
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { display_name: name.trim().slice(0, 80) } },
        });
        if (err) throw err;
        if (data.session) void navigate({ to: "/overview", replace: true });
        else setSent("confirm");
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: `${window.location.origin}/reset-password` });
        if (err) throw err;
        setSent("reset");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message === "Invalid login credentials" ? "That email and password do not match an account." : message);
      toast.error("Sign-in failed");
    } finally {
      setBusy(null);
    }
  };

  const title = mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your studio account" : "Reset your password";

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo className="size-7" />
          <span className="font-display text-sm font-semibold">S001 · AI Film Factory</span>
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MailCheck className="size-6" />
              </div>
              <h1 className="mt-5 text-2xl font-semibold">Check your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {sent === "confirm"
                  ? `We sent a confirmation link to ${email.trim()}. Open it to activate your account, then sign in.`
                  : `If an account exists for ${email.trim()}, a link to set a new password is on its way.`}
              </p>
              <Button variant="outline" className="mt-6" onClick={() => { setSent(null); setMode("signin"); }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">{title}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {mode === "forgot" ? "Enter your email and we will send you a reset link." : "Your projects, scripts and scenes are waiting."}
              </p>

              {mode !== "forgot" ? (
                <>
                  <div className="mt-7 grid gap-2.5">
                    <Button type="button" variant="outline" className="h-10 w-full border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#1f1f20] hover:text-[#E3E3E3]" style={{ paddingInline: 12, gap: 10 }} disabled={busy !== null} onClick={() => void oauth("google")}>
                      {busy === "google" ? <Loader2 className="animate-spin" /> : <GoogleLogo />}
                      Continue with Google
                    </Button>
                    <Button type="button" variant="outline" className="h-10 w-full" style={{ paddingInline: 12, gap: 10 }} disabled={busy !== null} onClick={() => void oauth("lovable")}>
                      {busy === "lovable" ? <Loader2 className="animate-spin" /> : <LovableMark className="size-[18px]!" />}
                      Continue with Lovable
                    </Button>
                  </div>
                  <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or with email
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              ) : <div className="mt-7" />}

              <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
                {mode === "signup" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                ) : null}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" autoComplete="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                {mode !== "forgot" ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {mode === "signin" ? (
                        <button type="button" className="text-xs text-muted-foreground hover:text-primary" onClick={() => { setMode("forgot"); setError(null); }}>
                          Forgot password?
                        </button>
                      ) : null}
                    </div>
                    <Input id="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
                    {mode === "signup" ? <p className="text-xs text-muted-foreground">At least 8 characters.</p> : null}
                  </div>
                ) : null}
                {error ? <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
                <Button type="submit" className="h-10 w-full" disabled={busy !== null}>
                  {busy === "email" ? <Loader2 className="animate-spin" /> : null}
                  {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "New to S001? " : "Already have an account? "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}>
                  {mode === "signin" ? "Create an account" : "Sign in"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
      <div className="sticky top-0 hidden h-screen overflow-hidden lg:block">
        <img src={cover.url} alt="A dim apartment overlooking a rainy neon city" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/30 to-transparent" />
        <div className="absolute inset-x-10 bottom-10">
          <p className="eyebrow text-primary">INT. VOSS APARTMENT – NIGHT</p>
          <p className="mt-2 max-w-md font-display text-xl text-foreground">Every production starts with a single page pinned to the wall.</p>
        </div>
      </div>
    </div>
  );
}
