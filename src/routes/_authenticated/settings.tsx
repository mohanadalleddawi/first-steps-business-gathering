import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useStudio, type StudioSettings } from "@/components/studio/studio-context";
import { Notice, PageHeader, Panel, Pill } from "@/components/studio/ui";
import { supabase } from "@/integrations/supabase/client";
import { ASPECT_RATIOS, LANGUAGES, PROVIDERS } from "@/lib/constants";
import { useCount, useRows } from "@/lib/data";
import { fileSize, shortDate } from "@/lib/format";
import { providerStatus } from "@/lib/pipeline";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: SettingsPage,
});

const SECTIONS = ["General", "Appearance", "Language", "AI Providers", "API Keys", "Storage", "Notifications", "Telegram", "Database", "Account"] as const;
type SectionName = (typeof SECTIONS)[number];
const EXPORT_TABLES = ["projects", "series", "episodes", "documents", "characters", "locations", "production_stages", "scenes", "shots", "media_assets", "shorts", "publish_posts", "cost_entries"] as const;

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b py-4 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,280px)] sm:items-center sm:gap-6">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex sm:justify-end">{children}</div>
    </div>
  );
}

function TextSetting({ value, onSave, placeholder, maxLength = 80, label }: { value: string; onSave: (v: string) => void; placeholder?: string; maxLength?: number; label: string }) {
  const [v, setV] = useState(value);
  return (
    <div className="flex w-full gap-2">
      <Input aria-label={label} value={v} maxLength={maxLength} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
      <Button variant="outline" disabled={v.trim() === value} onClick={() => onSave(v.trim())}>Save</Button>
    </div>
  );
}

function SettingsPage() {
  const { settings, updateSettings, profile, email, updateProfile, signOut, userId } = useStudio();
  const [section, setSection] = useState<SectionName>("General");
  const providers = useRows("provider_settings");
  const assets = useRows("media_assets", { eq: { is_demo: false } });
  const counts = {
    Projects: useCount("projects", { is_demo: false }), Characters: useCount("characters", { is_demo: false }), Locations: useCount("locations", { is_demo: false }),
    Scenes: useCount("scenes", { is_demo: false }), Shots: useCount("shots", { is_demo: false }), "Media files": useCount("media_assets", { is_demo: false }),
  };
  const [exporting, setExporting] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const set = (patch: StudioSettings, msg = "Settings saved") => void updateSettings(patch, msg);

  const exportData = async () => {
    setExporting(true);
    try {
      const out: Record<string, unknown[]> = {};
      for (const t of EXPORT_TABLES) {
        const rows: unknown[] = [];
        // Read every page so large tables export completely.
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase.from(t).select("*").eq("user_id", userId).order("id").range(from, from + 999);
          if (error) throw new Error(`${t}: ${error.message}`);
          rows.push(...(data ?? []));
          if (!data || data.length < 1000) break;
        }
        out[t] = rows;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...out }, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `s001-studio-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Your data was downloaded");
    } catch (e) {
      toast.error("Export failed", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setExporting(false);
    }
  };

  const changePassword = async () => {
    if (pw.next.length < 8) return void toast.error("The new password must be at least 8 characters.");
    if (!pw.current) return void toast.error("Enter your current password.");
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.next, current_password: pw.current } as Parameters<typeof supabase.auth.updateUser>[0]);
    setPwBusy(false);
    if (error) return void toast.error("Could not change password", { description: error.message });
    setPw({ current: "", next: "" });
    toast.success("Password changed");
  };

  const usage = assets.reduce((s, a) => s + a.size_bytes, 0);

  return (
    <>
      <PageHeader title="Settings" description="Preferences for you and your studio." />
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {SECTIONS.map((s) => (
              <li key={s} className="shrink-0">
                <button type="button" onClick={() => setSection(s)} aria-current={s === section} className={cn("w-full rounded-md px-3 py-2 text-start text-sm transition-colors hover:bg-accent", s === section ? "bg-accent font-medium text-foreground" : "text-muted-foreground")}>{s}</button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-3xl">
          {section === "General" ? (
            <Panel title="General">
              <Row label="Studio name" hint="Shown under the S001 logo in the sidebar.">
                <TextSetting label="Studio name" value={settings.studioName ?? ""} placeholder="AI Film Factory" maxLength={40} onSave={(v) => set({ studioName: v })} />
              </Row>
              <Row label="Show demo content" hint="Sample projects, characters, scenes and costs marked Demo. They are view only and never mixed into your own records.">
                <Switch aria-label="Show demo content" checked={settings.showDemo !== false} onCheckedChange={(c) => set({ showDemo: c }, c ? "Demo content shown" : "Demo content hidden")} />
              </Row>
              <Row label="Default aspect ratio" hint="Suggested when you plan new work.">
                <Select value={settings.defaultAspect ?? "16:9"} onValueChange={(v) => set({ defaultAspect: v })}>
                  <SelectTrigger className="w-40" aria-label="Default aspect ratio"><SelectValue /></SelectTrigger>
                  <SelectContent>{ASPECT_RATIOS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </Row>
              <Row label="Default production language">
                <Select value={settings.defaultLanguage ?? "English"} onValueChange={(v) => set({ defaultLanguage: v })}>
                  <SelectTrigger className="w-40" aria-label="Default production language"><SelectValue /></SelectTrigger>
                  <SelectContent>{LANGUAGES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </Row>
            </Panel>
          ) : null}

          {section === "Appearance" ? (
            <Panel title="Appearance">
              <Row label="Theme" hint="The studio uses one cinematic dark theme."><Pill>Dark</Pill></Row>
              <Row label="Accent color" hint="Used for primary buttons, highlights and progress.">
                <div className="flex gap-2">
                  {([["amber", "oklch(0.8 0.13 75)"], ["teal", "oklch(0.78 0.11 190)"], ["crimson", "oklch(0.7 0.17 15)"]] as const).map(([name, color]) => (
                    <button key={name} type="button" aria-label={`${name} accent`} aria-pressed={(settings.accent ?? "amber") === name} onClick={() => set({ accent: name }, "Accent updated")}
                      className={cn("size-8 rounded-full border-2 transition-transform hover:scale-110", (settings.accent ?? "amber") === name ? "border-foreground" : "border-transparent")} style={{ backgroundColor: color }} />
                  ))}
                </div>
              </Row>
              <Row label="Density" hint="Compact fits more on screen.">
                <Select value={settings.density ?? "comfortable"} onValueChange={(v) => set({ density: v as "comfortable" | "compact" })}>
                  <SelectTrigger className="w-40" aria-label="Density"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="comfortable">Comfortable</SelectItem><SelectItem value="compact">Compact</SelectItem></SelectContent>
                </Select>
              </Row>
            </Panel>
          ) : null}

          {section === "Language" ? (
            <Panel title="Language">
              <Row label="Interface language" hint="Arabic switches the whole layout to right-to-left.">
                <Select value={settings.language ?? "en"} onValueChange={(v) => set({ language: v as "en" | "ar" }, v === "ar" ? "تم التبديل إلى العربية" : "Switched to English")}>
                  <SelectTrigger className="w-40" aria-label="Interface language"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="en">English</SelectItem><SelectItem value="ar">العربية</SelectItem></SelectContent>
                </Select>
              </Row>
              <Notice className="mt-4" title="Arabic is prepared, not finished.">The navigation, top bar and common actions are translated and the layout mirrors correctly. Page content still appears in English until the full translation is added.</Notice>
            </Panel>
          ) : null}

          {section === "AI Providers" || section === "API Keys" ? (
            <Panel title={section} description={section === "API Keys" ? "Keys are write-only. Only the last four characters are ever shown." : "Which providers are switched on for future use."} action={<Button asChild size="sm" variant="outline"><Link to="/generation">Manage in AI Generation</Link></Button>}>
              <ul className="divide-y">
                {PROVIDERS.map((p) => {
                  const st = providers.find((x) => x.provider_key === p.key);
                  const status = providerStatus(!!st?.key_hint);
                  return (
                    <li key={p.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="min-w-0"><span className="block truncate text-sm font-medium">{p.name}</span><span className="block text-xs text-muted-foreground">{p.category}</span></span>
                      {section === "API Keys" ? (
                        <span className="text-end text-xs"><span className="block font-mono">{st?.key_hint ? `••••••••${st.key_hint}` : "No key stored"}</span>{st?.key_saved_at ? <span className="text-muted-foreground">Stored {shortDate(st.key_saved_at)}</span> : null}</span>
                      ) : (
                        <span className="flex items-center gap-2"><Pill tone={st?.enabled ? "info" : "muted"}>{st?.enabled ? "Enabled" : "Disabled"}</Pill><Pill tone={status.tone}>{status.label}</Pill></span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ) : null}

          {section === "Storage" ? (
            <Panel title="Storage">
              <Row label="Space used by your uploads"><span className="font-display text-lg font-semibold">{fileSize(usage)}</span></Row>
              <Row label="Files in the Media Library"><span className="text-sm">{assets.length}</span></Row>
              <Row label="Largest file allowed" hint="Images in forms are limited to 10 MB."><span className="text-sm">50 MB</span></Row>
              <Row label="Privacy" hint="Uploaded files are private to your account and opened through short-lived links."><Pill tone="success">Private</Pill></Row>
            </Panel>
          ) : null}

          {section === "Notifications" ? (
            <Panel title="Notifications">
              <Row label="In-app notifications" hint="The bell in the top bar lists recent activity."><Switch aria-label="In-app notifications" checked={settings.notifyInApp !== false} onCheckedChange={(c) => set({ notifyInApp: c })} /></Row>
              <Row label="Generation job updates" hint="Saved now; takes effect when AI generation is connected."><Switch aria-label="Generation job updates" checked={settings.notifyJobs !== false} onCheckedChange={(c) => set({ notifyJobs: c })} /></Row>
              <Row label="Approval requests" hint="Saved now; takes effect when team review is added."><Switch aria-label="Approval requests" checked={settings.notifyApprovals !== false} onCheckedChange={(c) => set({ notifyApprovals: c })} /></Row>
            </Panel>
          ) : null}

          {section === "Telegram" ? (
            <Panel title="Telegram" action={<Pill>Not Configured</Pill>}>
              <Notice tone="warning" className="mb-4" title="Telegram alerts are not connected yet.">You can save the chat you want alerts sent to. No message is sent until the Telegram bot integration is built.</Notice>
              <Row label="Chat ID" hint="The numeric ID of the chat or channel for future alerts.">
                <TextSetting label="Telegram chat ID" value={settings.telegramChatId ?? ""} placeholder="-1001234567890" maxLength={32} onSave={(v) => { if (v && !/^-?\d{4,20}$/.test(v)) return void toast.error("A chat ID contains only digits, optionally starting with a minus sign."); set({ telegramChatId: v }); }} />
              </Row>
              <Row label="Send alerts to Telegram" hint="Stored preference for when the integration exists."><Switch aria-label="Send alerts to Telegram" checked={settings.telegramEnabled === true} onCheckedChange={(c) => set({ telegramEnabled: c })} /></Row>
            </Panel>
          ) : null}

          {section === "Database" ? (
            <Panel title="Database" description="Your records are stored in the studio's Lovable Cloud database.">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Object.entries(counts).map(([k, v]) => (
                  <div key={k} className="rounded-lg border p-3"><dt className="eyebrow">{k}</dt><dd className="mt-2 font-display text-xl font-semibold tabular-nums">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">Counts show your own records only, not demo content.</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div><p className="text-sm font-medium">Export your data</p><p className="text-xs text-muted-foreground">Downloads every record you own as one JSON file. Uploaded files are not included.</p></div>
                <Button variant="outline" disabled={exporting} onClick={() => void exportData()}>{exporting ? <Loader2 className="animate-spin" /> : <Download />}Export data</Button>
              </div>
            </Panel>
          ) : null}

          {section === "Account" ? (
            <div className="space-y-5">
              <Panel title="Account">
                <Row label="Display name"><TextSetting label="Display name" value={profile.display_name} maxLength={80} onSave={(v) => { if (!v) return void toast.error("Enter a name."); void updateProfile({ display_name: v }); }} /></Row>
                <Row label="Email" hint="Used to sign in."><span className="truncate text-sm text-muted-foreground">{email}</span></Row>
                <Row label="Sign out" hint="Ends your session on this device."><Button variant="outline" onClick={() => void signOut()}>Sign out</Button></Row>
              </Panel>
              <Panel title="Change password" description="For accounts that sign in with email and password.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label htmlFor="pw-current">Current password</Label><Input id="pw-current" type="password" autoComplete="current-password" maxLength={128} value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} /></div>
                  <div className="space-y-1.5"><Label htmlFor="pw-next">New password</Label><Input id="pw-next" type="password" autoComplete="new-password" maxLength={128} value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} /></div>
                </div>
                <Button className="mt-4" disabled={pwBusy || !pw.current || !pw.next} onClick={() => void changePassword()}>{pwBusy ? <Loader2 className="animate-spin" /> : null}Change password</Button>
              </Panel>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
