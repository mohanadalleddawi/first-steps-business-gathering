import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Circle, CircleDot, OctagonAlert, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FormDialog, type Field } from "@/components/studio/form-dialog";
import { DemoBadge, EmptyState, PageHeader, Panel, ProgressBar, ProjectPicker, ReadOnlyNote, StatusBadge, useActiveProject } from "@/components/studio/ui";
import { STAGES, STAGE_STATUSES, opts, stageLabel } from "@/lib/constants";
import { logActivity, useRows, useSave, type Row } from "@/lib/data";
import { shortDate, timeAgo } from "@/lib/format";
import { summarize } from "@/lib/pipeline";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: "Production Studio | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: ProductionPage,
});

type Stage = Row<"production_stages">;
const NIL = "00000000-0000-0000-0000-000000000000";

const FIELDS: Field[] = [
  { name: "status", label: "Status", type: "select", options: opts(STAGE_STATUSES), half: true },
  { name: "progress", label: "Completion (%)", type: "number", required: true, min: 0, max: 100, half: true },
  { name: "start_date", label: "Start date", type: "date", half: true },
  { name: "notes", label: "Notes", type: "textarea", maxLength: 2000 },
];

function ProductionPage() {
  const qc = useQueryClient();
  const { projects, project, setProjectId, readOnly } = useActiveProject();
  const pid = project?.id ?? NIL;
  const stages = useRows("production_stages", { eq: { project_id: pid }, order: "position", asc: true });
  const scenes = useRows("scenes", { eq: { project_id: pid }, order: "position", asc: true });
  const assets = useRows("media_assets", { eq: { project_id: pid } });
  const characters = useRows("characters", { eq: { project_id: pid } });
  const docs = useRows("documents", { eq: { project_id: pid } });
  const activity = useRows("activity_log", { eq: { project_id: pid }, limit: 15 });
  const saveStage = useSave("production_stages");
  const saveProject = useSave("projects");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);

  if (!project) {
    return (
      <>
        <PageHeader title="Production Studio" description="The ten stages every production moves through." />
        <EmptyState icon={Workflow} title="No project yet" description="Create a project and its pipeline appears here." action={<Button asChild><Link to="/projects" search={{ new: true }}>New project</Link></Button>} />
      </>
    );
  }

  const stage = stages.find((s) => s.stage_key === openKey) ?? null;
  const related = (key: string) => {
    const cat = (c: string[]) => assets.filter((a) => c.includes(a.category)).length;
    switch (key) {
      case "story": case "script": return { assets: docs.filter((d) => d.kind === "story" && d.content).length, label: "documents" };
      case "bible": return { assets: docs.filter((d) => d.kind === "bible" && d.content).length, label: "documents" };
      case "characters": return { assets: characters.length, label: "characters" };
      case "images": return { assets: cat(["Images", "Characters", "Locations"]), label: "images" };
      case "video": return { assets: cat(["Videos"]), label: "videos" };
      case "audio": return { assets: cat(["Audio", "Music", "Sound Effects"]), label: "audio files" };
      default: return { assets: assets.length, label: "assets" };
    }
  };

  const update = async (target: Stage, patch: Partial<Stage>, message: string) => {
    await saveStage.mutateAsync({ values: { id: target.id, ...patch }, opts: { success: message } });
    const next = stages.map((s) => (s.id === target.id ? { ...s, ...patch } : s));
    await saveProject.mutateAsync({ values: { id: project.id, ...summarize(next) }, opts: { silent: true } });
    await logActivity("stage", `${stageLabel(target.stage_key)}: ${message.toLowerCase()} (${project.name})`, project.id);
    void qc.invalidateQueries({ queryKey: ["activity_log"] });
  };

  return (
    <>
      <PageHeader
        title="Production Studio"
        description="The ten stages every production moves through. Open a stage to update or approve it."
        actions={<ProjectPicker projects={projects} value={project.id} onChange={setProjectId} />}
      />
      {readOnly ? <div className="mb-5"><ReadOnlyNote /></div> : null}

      <section className="panel mb-6 flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-lg font-semibold">{project.name}</h2>
            {project.is_demo ? <DemoBadge /> : null}
            <StatusBadge status={project.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Current stage: <span className="text-foreground">{stageLabel(project.current_stage)}</span></p>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-72">
          <ProgressBar value={project.progress} className="h-2" />
          <span className="font-display text-lg font-semibold tabular-nums">{project.progress}%</span>
        </div>
      </section>

      <ol className="grid gap-x-0 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
        {STAGES.map((def, i) => {
          const s = stages.find((x) => x.stage_key === def.key);
          const status = s?.status ?? "not_started";
          const Icon = status === "approved" ? CheckCircle2 : status === "blocked" ? OctagonAlert : status === "not_started" ? Circle : CircleDot;
          const r = related(def.key);
          return (
            <li key={def.key} className="relative flex">
              {/* Connector to the next stage */}
              {i % 5 !== 4 ? <span aria-hidden className={cn("absolute top-9 -end-px z-10 hidden h-px w-4 translate-x-1/2 lg:block rtl:-translate-x-1/2", status === "approved" ? "bg-success" : "bg-border")} /> : null}
              <button
                type="button"
                disabled={!s}
                onClick={() => setOpenKey(def.key)}
                className={cn("panel mx-0 flex w-full flex-col p-4 text-start transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:mx-1.5 lg:mx-2", status === "in_progress" && "border-primary/40", status === "approved" && "border-success/30")}
              >
                <span className="flex items-center justify-between">
                  <span className="slate-id">STAGE {String(i + 1).padStart(2, "0")}</span>
                  <Icon className={cn("size-4", status === "approved" ? "text-success" : status === "blocked" ? "text-destructive" : status === "not_started" ? "text-muted-foreground/50" : "text-primary")} />
                </span>
                <span className="mt-2 text-sm font-semibold text-foreground">{def.label}</span>
                <span className="mt-3 flex items-center gap-2">
                  <ProgressBar value={s?.progress ?? 0} />
                  <span className="text-xs text-muted-foreground tabular-nums">{s?.progress ?? 0}%</span>
                </span>
                <span className="mt-3"><StatusBadge status={status} /></span>
                <dl className="mt-3 space-y-1 border-t pt-3 text-xs">
                  <span className="flex justify-between"><dt className="text-muted-foreground">Started</dt><dd>{shortDate(s?.start_date)}</dd></span>
                  <span className="flex justify-between"><dt className="text-muted-foreground">Updated</dt><dd>{s ? timeAgo(s.updated_at) : "—"}</dd></span>
                  <span className="flex justify-between"><dt className="text-muted-foreground">Related {r.label}</dt><dd>{r.assets}</dd></span>
                  <span className="flex justify-between"><dt className="text-muted-foreground">Related scenes</dt><dd>{scenes.length}</dd></span>
                </dl>
                <span className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">Open details<ChevronRight className="size-3 rtl:rotate-180" /></span>
              </button>
            </li>
          );
        })}
      </ol>

      <Sheet open={!!stage} onOpenChange={(o) => !o && setOpenKey(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {stage ? (
            <>
              <SheetHeader>
                <SheetTitle>{stageLabel(stage.stage_key)}</SheetTitle>
                <SheetDescription>Stage {stage.position} of 10 · {project.name}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-4 pb-6">
                <div className="flex items-center gap-3">
                  <StatusBadge status={stage.status} />
                  <ProgressBar value={stage.progress} />
                  <span className="text-sm font-medium tabular-nums">{stage.progress}%</span>
                </div>
                <dl className="space-y-2 text-sm">
                  {[["Start date", shortDate(stage.start_date)], ["Last updated", timeAgo(stage.updated_at)], ["Approved", stage.approved_at ? shortDate(stage.approved_at) : "Not yet"], [`Related ${related(stage.stage_key).label}`, String(related(stage.stage_key).assets)], ["Related scenes", String(scenes.length)]].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b border-dashed pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
                  ))}
                </dl>
                <div>
                  <p className="eyebrow">Notes</p>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{stage.notes || "No notes."}</p>
                </div>
                {!readOnly ? (
                  <div className="flex flex-wrap gap-2">
                    {stage.status !== "approved" ? (
                      <Button onClick={() => void update(stage, { status: "approved", progress: 100, approved_at: new Date().toISOString(), start_date: stage.start_date ?? new Date().toISOString().slice(0, 10) }, "Stage approved")}><CheckCircle2 />Approve stage</Button>
                    ) : (
                      <Button variant="outline" onClick={() => void update(stage, { status: "in_review", approved_at: null }, "Approval withdrawn")}>Withdraw approval</Button>
                    )}
                    <Button variant="outline" onClick={() => setEdit(true)}>Update stage</Button>
                  </div>
                ) : null}
                {scenes.length > 0 ? (
                  <div>
                    <p className="eyebrow">Related scenes</p>
                    <ul className="mt-2 space-y-1.5">
                      {scenes.slice(0, 8).map((sc) => (
                        <li key={sc.id} className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate"><span className="slate-id me-2">{sc.code}</span>{sc.title}</span>
                          <StatusBadge status={sc.status} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Panel className="mt-6" title="Approval and activity history" description={project.name}>
        {activity.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Updates and approvals for this project will be listed here.</p>
        ) : (
          <ol className="space-y-3">
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                <span className="min-w-0 flex-1">{a.message}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(a.created_at)}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      {stage ? (
        <FormDialog open={edit} onOpenChange={setEdit} title={`Update ${stageLabel(stage.stage_key)}`} fields={FIELDS} initial={stage} submitLabel="Save stage"
          onSubmit={(v) => {
            const status = String(v["status"]);
            return update(stage, {
              status, progress: status === "approved" ? 100 : Number(v["progress"]), start_date: (v["start_date"] as string | null) ?? null, notes: String(v["notes"] ?? ""),
              approved_at: status === "approved" ? (stage.approved_at ?? new Date().toISOString()) : null,
            }, "Stage updated");
          }} />
      ) : null}
    </>
  );
}
