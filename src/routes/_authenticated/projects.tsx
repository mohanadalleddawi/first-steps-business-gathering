import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Clapperboard, Copy, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Search, Trash2, Workflow } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FormDialog, type Values } from "@/components/studio/form-dialog";
import { projectFields } from "@/components/studio/project-form";
import { useStudio } from "@/components/studio/studio-context";
import { ConfirmDialog, DemoBadge, EmptyState, PageHeader, ProgressBar, StatusBadge, useConfirm } from "@/components/studio/ui";
import { useNewParam } from "@/hooks/use-new-param";
import { PROJECT_STATUSES, PROJECT_TYPES, statusLabel } from "@/lib/constants";
import { logActivity, useRemove, useRows, useSave, type Project } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { StudioImage } from "@/lib/media";

const search = z.object({
  new: z.boolean().optional(),
  q: z.string().optional(),
  type: z.string().optional(),
  status: z.string().optional(),
  sort: z.string().optional(),
  view: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/projects")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "Projects | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const { setProjectId } = useStudio();
  const projects = useRows("projects", { order: "updated_at" });
  const save = useSave("projects", ["production_stages"]);
  const remove = useRemove("projects", ["production_stages", "scenes", "characters", "locations", "documents"]);
  const [dialog, setDialog] = useState<{ open: boolean; row: Project | null }>({ open: false, row: null });
  const del = useConfirm<Project>();
  useNewParam(s.new, () => setDialog({ open: true, row: null }));

  const set = (patch: Partial<z.infer<typeof search>>) =>
    void navigate({ to: ".", search: (prev) => {
      const next = { ...prev, ...patch };
      return Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== "" && v !== "all"));
    }, replace: true });

  const q = (s.q ?? "").toLowerCase();
  const status = s.status ?? "all";
  const type = s.type ?? "all";
  const sort = s.sort ?? "updated";
  const view = s.view === "list" ? "list" : "grid";

  const rows = projects
    .filter((p) => (status === "archived" ? p.archived : !p.archived))
    .filter((p) => status === "all" || status === "archived" || p.status === status)
    .filter((p) => type === "all" || p.project_type === type)
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.genre.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : sort === "progress" ? b.progress - a.progress : sort === "created" ? b.created_at.localeCompare(a.created_at) : b.updated_at.localeCompare(a.updated_at),
    );

  const submit = async (values: Values) => {
    const row = dialog.row;
    await save.mutateAsync({
      values: row ? { id: row.id, ...values } : values,
      opts: row
        ? { success: "Project updated", activity: { type: "project", message: `Project updated: ${String(values["name"])}`, projectId: row.id } }
        : { success: "Project created with its ten production stages" },
    }).then(async (created) => {
      if (!row) {
        setProjectId(created.id);
        await logActivity("project", `Project created: ${created.name}`, created.id);
      }
    });
  };

  const duplicate = (p: Project) => {
    const { id: _id, user_id: _u, is_demo: _d, created_at: _c, updated_at: _up, ...rest } = p;
    save.mutate({
      values: { ...rest, name: `${p.name} (copy)`.slice(0, 120), status: "draft", progress: 0, current_stage: "story", archived: false },
      opts: { success: p.is_demo ? "Copied to your projects. You can edit this copy." : "Project duplicated", activity: { type: "project", message: `Project duplicated: ${p.name}` } },
    });
  };

  const open = (p: Project) => {
    setProjectId(p.id);
    void go({ to: "/production" });
  };

  const Menu = ({ p }: { p: Project }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon-sm" aria-label={`Actions for ${p.name}`}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => open(p)}><Workflow />Open in Production Studio</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => duplicate(p)}><Copy />{p.is_demo ? "Copy to my projects" : "Duplicate"}</DropdownMenuItem>
        {!p.is_demo ? (
          <>
            <DropdownMenuItem onSelect={() => setDialog({ open: true, row: p })}><Pencil />Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => save.mutate({ values: { id: p.id, archived: !p.archived }, opts: { success: p.archived ? "Project restored" : "Project archived" } })}>
              {p.archived ? <ArchiveRestore /> : <Archive />}
              {p.archived ? "Restore" : "Archive"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => del.ask(p)}><Trash2 />Delete</DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <PageHeader
        title="Projects"
        description="Every film, series, documentary and campaign in the studio."
        actions={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />New project</Button>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="ps-8" placeholder="Search projects" aria-label="Search projects" value={s.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <Select value={type} onValueChange={(v) => set({ type: v })}>
          <SelectTrigger className="w-44" aria-label="Filter by type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {PROJECT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => set({ status: v })}>
          <SelectTrigger className="w-44" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {PROJECT_STATUSES.map((t) => <SelectItem key={t} value={t}>{statusLabel(t)}</SelectItem>)}
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => set({ sort: v })}>
          <SelectTrigger className="w-44" aria-label="Sort"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="updated">Recently updated</SelectItem>
            <SelectItem value="created">Newest first</SelectItem>
            <SelectItem value="name">Name A–Z</SelectItem>
            <SelectItem value="progress">Most progress</SelectItem>
          </SelectContent>
        </Select>
        <ToggleGroup type="single" value={view} onValueChange={(v) => v && set({ view: v })} className="ms-auto rounded-md border p-0.5">
          <ToggleGroupItem value="grid" size="sm" aria-label="Grid view"><LayoutGrid /></ToggleGroupItem>
          <ToggleGroupItem value="list" size="sm" aria-label="List view"><List /></ToggleGroupItem>
        </ToggleGroup>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title={projects.length === 0 ? "No projects yet" : "No projects match these filters"}
          description={projects.length === 0 ? "Create a project to get a workspace with story, cast, scenes and a ten-stage pipeline." : "Try a different search, type or status."}
          action={projects.length === 0 ? <Button onClick={() => setDialog({ open: true, row: null })}><Plus />New project</Button> : <Button variant="outline" onClick={() => void navigate({ to: ".", search: {} })}>Clear filters</Button>}
        />
      ) : view === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((p) => (
            <article key={p.id} className="panel group flex flex-col overflow-hidden">
              <div className="relative">
                <button type="button" className="block w-full" onClick={() => open(p)} aria-label={`Open ${p.name}`}>
                  <StudioImage src={p.cover_image} alt={`${p.name} cover`} className="aspect-video w-full transition-transform duration-300 group-hover:scale-[1.02]" />
                </button>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent" />
                <div className="absolute start-3 top-3 flex gap-1.5">
                  {p.is_demo ? <DemoBadge /> : null}
                  {p.archived ? <StatusBadge status="archived" /> : null}
                </div>
                <div className="absolute end-3 top-3"><Menu p={p} /></div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 truncate text-base font-semibold text-foreground">{p.name}</h2>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-sm text-muted-foreground">{p.description || "No description yet."}</p>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  {[["Type", p.project_type], ["Language", p.language], ["Aspect ratio", p.aspect_ratio], ["Target duration", `${p.target_duration_min} min`]].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 border-b border-dashed pb-1.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="truncate font-medium text-foreground">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar value={p.progress} />
                  <span className="text-xs text-muted-foreground tabular-nums">{p.progress}%</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden lg:table-cell">Language</TableHead>
                <TableHead className="hidden lg:table-cell">Ratio</TableHead>
                <TableHead className="hidden xl:table-cell">Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-36">Progress</TableHead>
                <TableHead className="hidden xl:table-cell">Updated</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <StudioImage src={p.cover_image} alt="" className="h-10 w-16 shrink-0 rounded" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{p.name}</p>
                        {p.is_demo ? <DemoBadge className="mt-0.5" /> : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{p.project_type}</TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{p.language}</TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{p.aspect_ratio}</TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">{p.target_duration_min} min</TableCell>
                  <TableCell><StatusBadge status={p.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2"><ProgressBar value={p.progress} /><span className="w-9 text-end text-xs text-muted-foreground tabular-nums">{p.progress}%</span></div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">{timeAgo(p.updated_at)}</TableCell>
                  <TableCell><Menu p={p} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <FormDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))}
        title={dialog.row ? "Edit project" : "New project"}
        fields={projectFields(!!dialog.row)}
        initial={dialog.row ?? { project_type: "Short Film", language: "English", aspect_ratio: "16:9", target_duration_min: 10, budget: 0 }}
        onSubmit={submit}
        submitLabel={dialog.row ? "Save changes" : "Create project"}
      />
      <ConfirmDialog
        open={!!del.target}
        onOpenChange={(o) => !o && del.close()}
        title={`Delete "${del.target?.name ?? ""}"?`}
        description="This permanently deletes the project with its story, bible, characters, locations, scenes, shots and production stages. This cannot be undone."
        confirmLabel="Delete project"
        onConfirm={() => { if (del.target) remove.mutate({ id: del.target.id, success: "Project deleted" }); del.close(); }}
      />
    </>
  );
}
