import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CloudRain, Lightbulb, MapPin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cleanPalette, locationFields, projectOptions } from "@/components/studio/entity-forms";
import { FormDialog, type Values } from "@/components/studio/form-dialog";
import { ConfirmDialog, DemoBadge, EmptyState, PageHeader, Pill, useConfirm } from "@/components/studio/ui";
import { newSearch, useNewParam } from "@/hooks/use-new-param";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { nextCode } from "@/lib/format";
import { StudioImage } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/locations")({
  validateSearch: newSearch,
  head: () => ({ meta: [{ title: "Locations | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: LocationsPage,
});

type Location = Row<"locations">;

function Palette({ colors }: { colors: string[] }) {
  if (colors.length === 0) return <span className="text-xs text-muted-foreground">No palette</span>;
  return (
    <span className="flex gap-1" aria-label={`Color palette: ${colors.join(", ")}`}>
      {colors.map((c) => <span key={c} title={c} className="size-4 rounded-full border" style={{ backgroundColor: c }} />)}
    </span>
  );
}

function LocationsPage() {
  const s = Route.useSearch();
  const locations = useRows("locations", { order: "created_at", asc: true });
  const projects = useRows("projects");
  const save = useSave("locations");
  const remove = useRemove("locations", ["scenes"]);
  const [dialog, setDialog] = useState<{ open: boolean; row: Location | null }>({ open: false, row: null });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const del = useConfirm<Location>();
  const canCreate = projectOptions(projects).length > 0;
  const detail = locations.find((l) => l.id === detailId) ?? null;
  useNewParam(s.new, () => setDialog({ open: true, row: null }));

  const rows = locations
    .filter((l) => projectFilter === "all" || l.project_id === projectFilter)
    .filter((l) => !q || `${l.name} ${l.code} ${l.description} ${l.environment}`.toLowerCase().includes(q.toLowerCase()));

  const submit = async (values: Values) => {
    const row = dialog.row;
    const code = row?.code ?? nextCode("LOC-", locations.filter((l) => l.project_id === values["project_id"]).map((l) => l.code));
    await save.mutateAsync({
      values: { ...(row ? { id: row.id } : { code }), ...values, color_palette: cleanPalette(values["color_palette"]) },
      opts: { success: row ? "Location updated" : "Location added", activity: { type: "location", message: `Location ${row ? "updated" : "added"}: ${String(values["name"])}`, projectId: String(values["project_id"]) } },
    });
  };

  return (
    <>
      <PageHeader title="Locations" description="Every set, with its light, weather, palette and continuity rules." actions={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />Add location</Button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="ps-8" placeholder="Search locations" aria-label="Search locations" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-56" aria-label="Filter by project"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={MapPin} title={locations.length === 0 ? "No locations yet" : "No locations match"} description={locations.length === 0 ? "Add the places your story happens in, so every shot stays consistent." : "Try another search or project."} action={locations.length === 0 ? <Button onClick={() => setDialog({ open: true, row: null })}><Plus />Add location</Button> : undefined} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((l) => (
            <article key={l.id} className="panel group overflow-hidden">
              <button type="button" className="relative block w-full" onClick={() => setDetailId(l.id)} aria-label={`Open ${l.name}`}>
                <StudioImage src={l.image} alt={l.name} className="aspect-video w-full transition-transform duration-300 group-hover:scale-[1.02]" />
                <span className="absolute start-3 top-3 flex gap-1.5">{l.is_demo ? <DemoBadge /> : null}</span>
              </button>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="slate-id">{l.code}</span>
                  <Pill>{l.environment}</Pill>
                </div>
                <h2 className="mt-1.5 truncate text-base font-semibold text-foreground">{l.name}</h2>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{l.description || "No description yet."}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span className="flex min-w-0 items-center gap-1.5"><Lightbulb className="size-3.5 shrink-0" /><span className="truncate">{l.lighting || "Not set"}</span></span>
                  <span className="flex min-w-0 items-center gap-1.5"><CloudRain className="size-3.5 shrink-0" /><span className="truncate">{l.weather || "Not set"}</span></span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t pt-3">
                  <Palette colors={l.color_palette} />
                  {!l.is_demo ? (
                    <span className="flex gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${l.name}`} onClick={() => setDialog({ open: true, row: l })}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${l.name}`} onClick={() => del.ask(l)}><Trash2 /></Button>
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetailId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {detail ? (
            <>
              <SheetHeader>
                <SheetTitle>{detail.name}</SheetTitle>
                <SheetDescription>{detail.code} · {projects.find((p) => p.id === detail.project_id)?.name ?? "Unknown project"}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-4 pb-6">
                <StudioImage src={detail.image} alt={detail.name} className="aspect-video w-full rounded-lg border" />
                <p className="text-sm text-muted-foreground">{detail.description || "No description yet."}</p>
                <dl className="space-y-2.5 text-sm">
                  {[["Environment", detail.environment], ["Lighting", detail.lighting || "—"], ["Weather", detail.weather || "—"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b border-dashed pb-2">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-end font-medium">{v}</dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 border-b border-dashed pb-2">
                    <dt className="text-muted-foreground">Color palette</dt>
                    <dd><Palette colors={detail.color_palette} /></dd>
                  </div>
                </dl>
                <div>
                  <p className="eyebrow">Continuity notes</p>
                  <p className="mt-2 text-sm whitespace-pre-wrap text-foreground">{detail.continuity_notes || "None recorded."}</p>
                </div>
                {!detail.is_demo ? <Button variant="outline" onClick={() => { setDialog({ open: true, row: detail }); setDetailId(null); }}><Pencil />Edit location</Button> : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <FormDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))}
        title={dialog.row ? "Edit location" : "Add location"}
        description={canCreate ? undefined : "You need a project of your own first. Create one in Projects, then add its locations."}
        fields={canCreate ? locationFields(projects) : []}
        initial={dialog.row ?? { environment: "Interior", project_id: projectOptions(projects)[0]?.value }}
        onSubmit={canCreate ? submit : async () => undefined}
        submitLabel={!canCreate ? "Close" : dialog.row ? "Save changes" : "Add location"}
      />
      <ConfirmDialog open={!!del.target} onOpenChange={(o) => !o && del.close()} title={`Delete ${del.target?.name ?? ""}?`} description="The location is permanently deleted. Scenes that used it are kept without a location."
        onConfirm={() => { if (del.target) remove.mutate({ id: del.target.id, success: "Location deleted" }); del.close(); }} />
    </>
  );
}
