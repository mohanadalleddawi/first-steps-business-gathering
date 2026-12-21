import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, Circle, CircleDot, Clapperboard, Clock, DollarSign, Film, Layers, Plus, Sparkles, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useStudio } from "@/components/studio/studio-context";
import { DemoBadge, EmptyState, Notice, PageHeader, Panel, ProgressBar, StatusBadge, useActiveProject, ProjectPicker } from "@/components/studio/ui";
import { supabase } from "@/integrations/supabase/client";
import { STAGES, stageLabel } from "@/lib/constants";
import { useCount, useRows } from "@/lib/data";
import { money, timeAgo } from "@/lib/format";
import { StudioImage } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/overview")({
  head: () => ({ meta: [{ title: "Overview | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: Overview,
});

function useTotalCost() {
  const { showDemo } = useStudio();
  return useSuspenseQuery({
    queryKey: ["cost_entries", "total", showDemo],
    queryFn: async () => {
      let q = supabase.from("cost_by_project").select("total, is_demo");
      if (!showDemo) q = q.eq("is_demo", false);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data ?? []).reduce((s, r) => s + Number(r.total ?? 0), 0);
    },
  }).data;
}

function Overview() {
  const { profile, showDemo } = useStudio();
  const { projects, project, setProjectId } = useActiveProject();
  const allProjects = useRows("projects", { order: "updated_at" });
  const activity = useRows("activity_log", { limit: 8 });
  const jobs = useRows("generation_jobs", { limit: 8 });
  const scenes = useRows("scenes");
  const stages = useRows("production_stages", { eq: { project_id: project?.id ?? "00000000-0000-0000-0000-000000000000" }, order: "position", asc: true });
  const seriesCount = useCount("series");
  const episodeCount = useCount("episodes");
  const sceneCount = useCount("scenes");
  const jobCount = useCount("generation_jobs");
  const totalCost = useTotalCost();

  const live = allProjects.filter((p) => !p.archived);
  const active = live.filter((p) => ["pre_production", "in_production", "post_production"].includes(p.status)).length;
  const completed = live.filter((p) => p.status === "completed").length;
  const hasDemo = showDemo && allProjects.some((p) => p.is_demo);

  const metrics = [
    { label: "Total projects", value: live.length, icon: Clapperboard },
    { label: "Active projects", value: active, icon: Activity },
    { label: "Total series", value: seriesCount, icon: Tv },
    { label: "Total episodes", value: episodeCount, icon: Layers },
    { label: "Total scenes", value: sceneCount, icon: Film },
    { label: "Completed productions", value: completed, icon: CheckCircle2 },
    { label: "AI generation jobs", value: jobCount, icon: Sparkles },
    { label: "Total production costs", value: money(totalCost), icon: DollarSign },
  ];

  return (
    <>
      <PageHeader
        title={`Good to see you${profile.display_name ? `, ${profile.display_name.split(" ")[0]}` : ""}`}
        description="Where every production stands right now."
        actions={
          <Button asChild>
            <Link to="/projects" search={{ new: true }}><Plus />New project</Link>
          </Button>
        }
      />

      {hasDemo ? (
        <Notice className="mb-6" title="These figures include sample content.">
          Rows marked Demo are examples so you can see the studio in use. Turn them off in Settings → General. Costs shown for demo rows are illustrative, not real provider prices or spending.
        </Notice>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="eyebrow">{m.label}</p>
              <m.icon className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-3 font-display text-2xl font-semibold text-foreground tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Production overview" description="Current projects" bodyClassName="p-0" action={<Button asChild variant="ghost" size="sm"><Link to="/projects">View all</Link></Button>}>
          {live.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Clapperboard} title="No projects yet" description="Create your first project to start tracking a production." action={<Button asChild><Link to="/projects" search={{ new: true }}><Plus />New project</Link></Button>} />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Type</TableHead>
                  <TableHead className="w-36">Progress</TableHead>
                  <TableHead className="hidden md:table-cell">Current stage</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Updated</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {live.slice(0, 6).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-3">
                        <StudioImage src={p.cover_image} alt={p.name} className="h-10 w-16 shrink-0 rounded" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{p.name}</p>
                          {p.is_demo ? <DemoBadge className="mt-0.5" /> : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground 2xl:table-cell">{p.project_type}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <ProgressBar value={p.progress} />
                        <span className="w-9 text-end text-xs text-muted-foreground tabular-nums">{p.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{stageLabel(p.current_stage)}</TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground 2xl:table-cell">{timeAgo(p.updated_at)}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <Panel title="Recent activity">
          {activity.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Activity appears here as you create and update work.</p>
          ) : (
            <ol className="space-y-4">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">{a.message}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      {timeAgo(a.created_at)}
                      {a.is_demo ? <DemoBadge /> : null}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title="Production pipeline"
        description={project ? project.name : "No project selected"}
        action={projects.length > 0 ? <ProjectPicker projects={projects} value={project?.id ?? null} onChange={setProjectId} /> : undefined}
      >
        {stages.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Create a project to see its ten production stages.</p>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STAGES.map((def, i) => {
              const s = stages.find((x) => x.stage_key === def.key);
              const status = s?.status ?? "not_started";
              const Icon = status === "approved" ? CheckCircle2 : status === "not_started" ? Circle : CircleDot;
              return (
                <li key={def.key} className="rounded-lg border bg-surface-raised/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="slate-id">{String(i + 1).padStart(2, "0")}</span>
                    <Icon className={cn("size-4", status === "approved" ? "text-success" : status === "not_started" ? "text-muted-foreground/50" : "text-primary")} />
                  </div>
                  <p className="mt-2 truncate text-sm font-medium text-foreground">{def.label}</p>
                  <ProgressBar value={s?.progress ?? 0} className="mt-2.5" />
                  <div className="mt-2.5"><StatusBadge status={status} /></div>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      <Panel className="mt-6" title="Generation queue" description="No AI engine is connected yet, so real jobs do not run. Demo rows show how the queue will look." bodyClassName="p-0">
        {jobs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">The queue is empty. Jobs will appear here once AI providers are connected.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job ID</TableHead>
                <TableHead>Project</TableHead>
                <TableHead className="hidden md:table-cell">Scene</TableHead>
                <TableHead className="hidden sm:table-cell">Provider</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-36">Progress</TableHead>
                <TableHead className="hidden lg:table-cell">Est. completion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="slate-id text-foreground">{j.code}</span>
                      {j.is_demo ? <DemoBadge /> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{allProjects.find((p) => p.id === j.project_id)?.name ?? "—"}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{scenes.find((s) => s.id === j.scene_id)?.code ?? "—"}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{j.provider || "—"}</TableCell>
                  <TableCell><StatusBadge status={j.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ProgressBar value={j.progress} />
                      <span className="w-9 text-end text-xs text-muted-foreground tabular-nums">{j.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {j.status === "running" || j.status === "queued" ? (
                      <span className="inline-flex items-center gap-1"><Clock className="size-3" />~{j.eta_minutes ?? "?"} min</span>
                    ) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
