import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, KeyRound, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DemoBadge, Notice, PageHeader, Panel, Pill, ProgressBar, StatusBadge } from "@/components/studio/ui";
import { supabase } from "@/integrations/supabase/client";
import { PROVIDERS, PROVIDER_CATEGORIES, type ProviderDef } from "@/lib/constants";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { shortDate, timeAgo } from "@/lib/format";
import { providerStatus } from "@/lib/pipeline";

export const Route = createFileRoute("/_authenticated/generation")({
  head: () => ({ meta: [{ title: "AI Generation | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: GenerationPage,
});

type Setting = Row<"provider_settings">;

function ProviderCard({ def, setting }: { def: ProviderDef; setting: Setting | undefined }) {
  const qc = useQueryClient();
  const save = useSave("provider_settings");
  const [key, setKey] = useState("");
  const [docs, setDocs] = useState(setting?.docs_url || def.docs);
  const [busy, setBusy] = useState(false);
  const hasKey = !!setting?.key_hint;
  const status = providerStatus(hasKey);

  const upsert = (patch: Partial<Setting>, success: string) =>
    save.mutateAsync({ values: setting ? { id: setting.id, ...patch } : { provider_key: def.key, ...patch }, opts: { success } });

  const saveKey = async () => {
    const value = key.trim();
    if (value.length < 8) return void toast.error("That key looks too short. Paste the full API key.");
    if (value.length > 500) return void toast.error("API keys can be at most 500 characters.");
    setBusy(true);
    const { error } = await supabase.rpc("save_provider_key", { p_provider: def.key, p_key: value });
    setBusy(false);
    if (error) return void toast.error("Could not save the key", { description: error.message });
    setKey("");
    await qc.invalidateQueries({ queryKey: ["provider_settings"] });
    toast.success(`${def.name} key stored. It will never be shown again.`);
  };

  const removeKey = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("remove_provider_key", { p_provider: def.key });
    setBusy(false);
    if (error) return void toast.error("Could not remove the key", { description: error.message });
    await qc.invalidateQueries({ queryKey: ["provider_settings"] });
    toast.success(`${def.name} key removed`);
  };

  const validDocs = /^https?:\/\/\S+$/.test(docs.trim());

  return (
    <article className="panel flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{def.name}</h3>
          <p className="text-xs text-muted-foreground">{def.category}</p>
        </div>
        <Switch checked={setting?.enabled ?? false} aria-label={`Enable ${def.name}`} onCheckedChange={(c) => void upsert({ enabled: c }, c ? `${def.name} enabled for future use` : `${def.name} disabled`)} />
      </div>
      <dl className="mt-4 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2"><dt className="text-muted-foreground">Connection</dt><dd><Pill tone={status.tone}>{status.label}</Pill></dd></div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">API key</dt>
          <dd className="font-mono text-foreground">{hasKey ? `••••••••${setting?.key_hint ?? ""}` : "Not stored"}</dd>
        </div>
        {hasKey ? <div className="flex items-center justify-between gap-2"><dt className="text-muted-foreground">Stored</dt><dd>{shortDate(setting?.key_saved_at)}</dd></div> : null}
      </dl>
      <div className="mt-4 space-y-1.5">
        <Label htmlFor={`key-${def.key}`} className="text-xs">{hasKey ? "Replace API key" : "API key"}</Label>
        <div className="flex gap-2">
          <Input id={`key-${def.key}`} type="password" autoComplete="off" maxLength={500} placeholder="Paste key" value={key} onChange={(e) => setKey(e.target.value)} />
          <Button size="sm" className="h-9" disabled={busy || key.trim().length === 0} onClick={() => void saveKey()}>{busy ? <Loader2 className="animate-spin" /> : <KeyRound />}Save</Button>
          {hasKey ? <Button size="icon" variant="ghost" disabled={busy} aria-label={`Remove ${def.name} key`} onClick={() => void removeKey()}><Trash2 /></Button> : null}
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        <Label htmlFor={`docs-${def.key}`} className="text-xs">Documentation link</Label>
        <div className="flex gap-2">
          <Input id={`docs-${def.key}`} maxLength={300} value={docs} onChange={(e) => setDocs(e.target.value)} onBlur={() => { if (validDocs && docs.trim() !== (setting?.docs_url || def.docs)) void upsert({ docs_url: docs.trim() }, "Documentation link saved"); }} aria-invalid={!validDocs} />
          <Button asChild={validDocs} size="icon" variant="ghost" disabled={!validDocs} aria-label={`Open ${def.name} documentation`}>
            {validDocs ? <a href={docs.trim()} target="_blank" rel="noreferrer noopener"><ExternalLink /></a> : <ExternalLink />}
          </Button>
        </div>
        {!validDocs ? <p className="text-xs text-destructive">Enter a full web address starting with https://</p> : null}
      </div>
    </article>
  );
}

function GenerationPage() {
  const settings = useRows("provider_settings");
  const jobs = useRows("generation_jobs", { limit: 50 });
  const projects = useRows("projects");
  const shots = useRows("shots");
  const removeJob = useRemove("generation_jobs");

  return (
    <>
      <PageHeader title="AI Generation" description="Prepare the providers that will power story, image, video, voice and music generation." />
      <Notice tone="warning" className="mb-6" title="No provider is connected to the studio yet.">
        You can store keys, switch providers on and keep documentation links now. Nothing is sent to any provider until the generation engine is built, so a stored key shows as
        {" "}<span className="text-foreground">Requires API Integration</span>, never as Connected. Keys are write-only: after saving, only the last four characters are shown.
      </Notice>

      <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>Status key:</span>
        <Pill tone="success">Connected</Pill><span>verified by a live integration (not available yet)</span>
        <Pill tone="warning">Requires API Integration</Pill><span>key stored, waiting for the engine</span>
        <Pill>Not Configured</Pill><span>no key</span>
        <Pill tone="primary">Demo</Pill><span>sample or simulated</span>
      </div>

      <div className="space-y-8">
        {PROVIDER_CATEGORIES.map((cat) => (
          <section key={cat}>
            <h2 className="eyebrow mb-3">{cat}</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {PROVIDERS.filter((p) => p.category === cat).map((p) => {
                const st = settings.find((x) => x.provider_key === p.key);
                return <ProviderCard key={`${p.key}:${st?.id ?? "new"}`} def={p} setting={st} />;
              })}
            </div>
          </section>
        ))}
      </div>

      <Panel className="mt-8" title="Generation jobs" description="Demo rows are samples. Simulated rows are logged when you press Regenerate (demo) on a shot." bodyClassName="p-0">
        {jobs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">No jobs yet. Real jobs will be listed here once a provider is integrated.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job ID</TableHead><TableHead>Project</TableHead><TableHead className="hidden md:table-cell">Shot</TableHead><TableHead className="hidden sm:table-cell">Type</TableHead>
                <TableHead className="hidden sm:table-cell">Provider</TableHead><TableHead>Status</TableHead><TableHead className="w-32">Progress</TableHead><TableHead className="hidden lg:table-cell">Created</TableHead><TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell><span className="flex items-center gap-2"><span className="slate-id text-foreground">{j.code}</span>{j.is_demo ? <DemoBadge /> : null}</span></TableCell>
                  <TableCell className="text-muted-foreground">{projects.find((p) => p.id === j.project_id)?.name ?? "—"}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{shots.find((s) => s.id === j.shot_id)?.code ?? "—"}</TableCell>
                  <TableCell className="hidden text-muted-foreground capitalize sm:table-cell">{j.kind}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{j.provider || "—"}</TableCell>
                  <TableCell><StatusBadge status={j.status} /></TableCell>
                  <TableCell><ProgressBar value={j.progress} /></TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{timeAgo(j.created_at)}</TableCell>
                  <TableCell>{!j.is_demo ? <Button variant="ghost" size="icon-sm" aria-label={`Remove job ${j.code}`} onClick={() => removeJob.mutate({ id: j.id, success: "Job removed" })}><Trash2 /></Button> : null}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
