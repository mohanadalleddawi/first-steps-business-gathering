import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, MapPin, Pencil, Plus, Trash2, Tv, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDialog, type Field, type Values } from "@/components/studio/form-dialog";
import { useStudio } from "@/components/studio/studio-context";
import { ConfirmDialog, DemoBadge, EmptyState, PageHeader, Panel, ProgressBar, StatusBadge, useConfirm } from "@/components/studio/ui";
import { newSearch, useNewParam } from "@/hooks/use-new-param";
import { EPISODE_STATUSES, SERIES_STATUSES, opts } from "@/lib/constants";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { StudioImage } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/series")({
  validateSearch: newSearch,
  head: () => ({ meta: [{ title: "Series | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: SeriesPage,
});

type Series = Row<"series">;
type Episode = Row<"episodes">;
const NIL = "00000000-0000-0000-0000-000000000000";

function SeriesPage() {
  const s = Route.useSearch();
  const { setProjectId } = useStudio();
  const series = useRows("series", { order: "created_at", asc: true });
  const projects = useRows("projects");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const current = series.find((x) => x.id === selectedId) ?? series[0] ?? null;
  const episodes = useRows("episodes", { eq: { series_id: current?.id ?? NIL }, order: "number", asc: true });
  const characters = useRows("characters", { eq: { project_id: current?.project_id ?? NIL } });
  const locations = useRows("locations", { eq: { project_id: current?.project_id ?? NIL } });
  const saveSeries = useSave("series");
  const removeSeries = useRemove("series", ["episodes"]);
  const saveEpisode = useSave("episodes");
  const removeEpisode = useRemove("episodes");
  const [seriesDialog, setSeriesDialog] = useState<{ open: boolean; row: Series | null }>({ open: false, row: null });
  const [epDialog, setEpDialog] = useState<{ open: boolean; row: Episode | null }>({ open: false, row: null });
  const delSeries = useConfirm<Series>();
  const delEpisode = useConfirm<Episode>();
  useNewParam(s.new, () => setSeriesDialog({ open: true, row: null }));

  const ownProjects = projects.filter((p) => !p.is_demo && !p.archived);
  const readOnly = current?.is_demo ?? true;
  const project = projects.find((p) => p.id === current?.project_id);
  const overall = episodes.length ? Math.round(episodes.reduce((a, e) => a + e.progress, 0) / episodes.length) : 0;

  const seriesFields: Field[] = [
    { name: "title", label: "Series title", required: true, maxLength: 120, placeholder: "The First Story" },
    { name: "code", label: "Series code", required: true, maxLength: 12, half: true, placeholder: "S001", help: "Used as the prefix of episode codes." },
    { name: "status", label: "Status", type: "select", options: opts(SERIES_STATUSES), half: true },
    { name: "project_id", label: "Linked project", type: "select", nullable: true, options: ownProjects.map((p) => ({ value: p.id, label: p.name })), help: "Characters, locations and the Production Bible come from the linked project." },
    { name: "description", label: "Description", type: "textarea", maxLength: 1000 },
    { name: "cover_image", label: "Cover image", type: "image", folder: "covers" },
  ];
  const episodeFields: Field[] = [
    { name: "title", label: "Episode title", required: true, maxLength: 120 },
    { name: "number", label: "Episode number", type: "number", required: true, min: 1, max: 999, half: true },
    { name: "duration_min", label: "Duration (minutes)", type: "number", required: true, min: 1, max: 600, half: true },
    { name: "status", label: "Status", type: "select", options: opts(EPISODE_STATUSES), half: true },
    { name: "progress", label: "Progress (%)", type: "number", min: 0, max: 100, half: true },
    { name: "synopsis", label: "Synopsis", type: "textarea", maxLength: 1000 },
  ];

  return (
    <>
      <PageHeader title="Series" description="Seasons, episodes and what they share." actions={<Button onClick={() => setSeriesDialog({ open: true, row: null })}><Plus />New series</Button>} />

      {series.length === 0 || !current ? (
        <EmptyState icon={Tv} title="No series yet" description="Create a series to plan its episodes and track each one to completion." action={<Button onClick={() => setSeriesDialog({ open: true, row: null })}><Plus />New series</Button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ul className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Series list">
            {series.map((x) => (
              <li key={x.id} className="shrink-0">
                <button type="button" onClick={() => setSelectedId(x.id)} aria-current={x.id === current.id} className={cn("panel flex w-full items-center gap-3 p-2.5 text-start transition-colors hover:bg-accent/50", x.id === current.id && "border-primary/50")}>
                  <StudioImage src={x.cover_image} alt="" className="h-12 w-16 shrink-0 rounded" />
                  <span className="min-w-0">
                    <span className="slate-id block">{x.code}</span>
                    <span className="block truncate text-sm font-medium text-foreground">{x.title}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="min-w-0 space-y-5">
            <section className="panel overflow-hidden">
              <div className="grid gap-0 md:grid-cols-[280px_minmax(0,1fr)]">
                <StudioImage src={current.cover_image} alt={`${current.title} cover`} className="aspect-video size-full md:aspect-auto" priority />
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="slate-id">{current.code}{project ? ` · ${project.name}` : ""}</p>
                      <h2 className="mt-1 text-xl font-semibold">{current.code} – {current.title}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      {current.is_demo ? <DemoBadge /> : null}
                      <StatusBadge status={current.status} />
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{current.description || "No description yet."}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <ProgressBar value={overall} />
                    <span className="text-xs whitespace-nowrap text-muted-foreground">{overall}% across {episodes.length} episode{episodes.length === 1 ? "" : "s"}</span>
                  </div>
                  {!readOnly ? (
                    <div className="mt-5 flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setSeriesDialog({ open: true, row: current })}><Pencil />Edit series</Button>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => delSeries.ask(current)}><Trash2 />Delete</Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            <Panel title="Episodes" description="In running order" action={!readOnly ? <Button size="sm" variant="outline" onClick={() => setEpDialog({ open: true, row: null })}><Plus />Add episode</Button> : undefined}>
              {episodes.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No episodes yet. Add the first one to start the season.</p>
              ) : (
                <ol className="relative grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {episodes.map((e) => (
                    <li key={e.id} className="rounded-lg border bg-surface-raised/40 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="slate-id text-primary">{e.code}</span>
                        <StatusBadge status={e.status} />
                      </div>
                      <h3 className="mt-2 truncate text-sm font-semibold text-foreground">{e.title}</h3>
                      <p className="mt-1 line-clamp-2 min-h-8 text-xs text-muted-foreground">{e.synopsis || "No synopsis yet."}</p>
                      <div className="mt-3 flex items-center gap-2">
                        <ProgressBar value={e.progress} />
                        <span className="text-xs text-muted-foreground tabular-nums">{e.progress}%</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">{e.duration_min} min</span>
                        {!readOnly ? (
                          <span className="flex gap-1">
                            <Button variant="ghost" size="icon-xs" aria-label={`Edit ${e.code}`} onClick={() => setEpDialog({ open: true, row: e })}><Pencil /></Button>
                            <Button variant="ghost" size="icon-xs" aria-label={`Delete ${e.code}`} onClick={() => delEpisode.ask(e)}><Trash2 /></Button>
                          </span>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <div className="grid gap-5 xl:grid-cols-3">
              <Panel title="Character continuity" description="Cast shared by every episode" action={<Users className="size-4 text-muted-foreground" />}>
                {characters.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{current.project_id ? "The linked project has no characters yet." : "Link a project to share its characters."}</p>
                ) : (
                  <ul className="space-y-2.5">
                    {characters.map((c) => (
                      <li key={c.id}>
                        <Link to="/characters/$characterId" params={{ characterId: c.id }} className="flex items-center gap-3 rounded-md p-1 hover:bg-accent/60">
                          <StudioImage src={c.portrait} alt="" className="size-9 shrink-0 rounded-full" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">{c.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{c.role}</span>
                          </span>
                          <StatusBadge status={c.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="Shared locations" description="Sets reused across the season" action={<MapPin className="size-4 text-muted-foreground" />}>
                {locations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{current.project_id ? "The linked project has no locations yet." : "Link a project to share its locations."}</p>
                ) : (
                  <ul className="space-y-2.5">
                    {locations.map((l) => (
                      <li key={l.id} className="flex items-center gap-3">
                        <StudioImage src={l.image} alt="" className="h-9 w-14 shrink-0 rounded" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">{l.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{l.environment} · {l.code}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="Production Bible" description="Rules for the whole series" action={<BookOpen className="size-4 text-muted-foreground" />}>
                <p className="text-sm text-muted-foreground">
                  {current.project_id ? "Story, visual, voice and continuity rules are kept with the linked project." : "Link a project to keep a Production Bible for this series."}
                </p>
                {current.project_id ? (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link to="/bible" onClick={() => setProjectId(current.project_id)}>Open Production Bible</Link>
                  </Button>
                ) : null}
              </Panel>
            </div>
          </div>
        </div>
      )}

      <FormDialog
        open={seriesDialog.open}
        onOpenChange={(o) => setSeriesDialog((d) => ({ ...d, open: o }))}
        title={seriesDialog.row ? "Edit series" : "New series"}
        fields={seriesFields}
        initial={seriesDialog.row ?? { code: `S${String(series.filter((x) => !x.is_demo).length + 1).padStart(3, "0")}`, status: "development" }}
        onSubmit={async (values: Values) => {
          const row = await saveSeries.mutateAsync({
            values: seriesDialog.row ? { id: seriesDialog.row.id, ...values } : values,
            opts: { success: seriesDialog.row ? "Series updated" : "Series created", activity: { type: "project", message: `Series ${seriesDialog.row ? "updated" : "created"}: ${String(values["title"])}` } },
          });
          setSelectedId(row.id);
        }}
        submitLabel={seriesDialog.row ? "Save changes" : "Create series"}
      />
      <FormDialog
        open={epDialog.open}
        onOpenChange={(o) => setEpDialog((d) => ({ ...d, open: o }))}
        title={epDialog.row ? `Edit ${epDialog.row.code}` : "Add episode"}
        fields={episodeFields}
        initial={epDialog.row ?? { number: (episodes.at(-1)?.number ?? 0) + 1, duration_min: 45, status: "planned", progress: 0 }}
        onSubmit={async (values: Values) => {
          if (!current) return;
          const code = `${current.code}-E${String(values["number"]).padStart(3, "0")}`;
          await saveEpisode.mutateAsync({
            values: epDialog.row ? { id: epDialog.row.id, ...values, code } : { ...values, code, series_id: current.id },
            opts: { success: epDialog.row ? "Episode updated" : `Episode ${code} added` },
          });
        }}
        submitLabel={epDialog.row ? "Save changes" : "Add episode"}
      />
      <ConfirmDialog open={!!delSeries.target} onOpenChange={(o) => !o && delSeries.close()} title={`Delete "${delSeries.target?.title ?? ""}"?`} description="The series and all of its episodes are permanently deleted. The linked project is kept." confirmLabel="Delete series"
        onConfirm={() => { if (delSeries.target) removeSeries.mutate({ id: delSeries.target.id, success: "Series deleted" }); setSelectedId(null); delSeries.close(); }} />
      <ConfirmDialog open={!!delEpisode.target} onOpenChange={(o) => !o && delEpisode.close()} title={`Delete ${delEpisode.target?.code ?? ""}?`} description="This episode is permanently deleted. Scenes that pointed to it are kept without an episode."
        onConfirm={() => { if (delEpisode.target) removeEpisode.mutate({ id: delEpisode.target.id, success: "Episode deleted" }); delEpisode.close(); }} />
    </>
  );
}
