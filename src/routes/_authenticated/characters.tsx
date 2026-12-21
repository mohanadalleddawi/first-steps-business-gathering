import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MoreHorizontal, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { characterFields, projectOptions } from "@/components/studio/entity-forms";
import { FormDialog, type Values } from "@/components/studio/form-dialog";
import { ConfirmDialog, DemoBadge, EmptyState, PageHeader, StatusBadge, useConfirm } from "@/components/studio/ui";
import { newSearch, useNewParam } from "@/hooks/use-new-param";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { nextCode } from "@/lib/format";
import { StudioImage } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/characters")({
  validateSearch: newSearch,
  head: () => ({ meta: [{ title: "Characters | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: CharactersPage,
});

type Character = Row<"characters">;

function CharactersPage() {
  const s = Route.useSearch();
  const characters = useRows("characters", { order: "created_at", asc: true });
  const projects = useRows("projects");
  const save = useSave("characters");
  const remove = useRemove("characters");
  const [dialog, setDialog] = useState<{ open: boolean; row: Character | null }>({ open: false, row: null });
  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const del = useConfirm<Character>();
  const canCreate = projectOptions(projects).length > 0;
  useNewParam(s.new, () => setDialog({ open: true, row: null }));

  const rows = characters
    .filter((c) => projectFilter === "all" || c.project_id === projectFilter)
    .filter((c) => !q || `${c.name} ${c.role} ${c.code} ${c.description}`.toLowerCase().includes(q.toLowerCase()));

  const submit = async (values: Values) => {
    const row = dialog.row;
    const code = row?.code ?? nextCode("CH-", characters.filter((c) => c.project_id === values["project_id"]).map((c) => c.code));
    await save.mutateAsync({
      values: row ? { id: row.id, ...values } : { ...values, code },
      opts: { success: row ? "Character updated" : "Character added", activity: { type: "character", message: `Character ${row ? "updated" : "added"}: ${String(values["name"])}`, projectId: String(values["project_id"]) } },
    });
  };

  return (
    <>
      <PageHeader title="Characters" description="The cast of every production, with looks, voices and references." actions={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />Add character</Button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="ps-8" placeholder="Search characters" aria-label="Search characters" value={q} onChange={(e) => setQ(e.target.value)} />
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
        <EmptyState icon={Users} title={characters.length === 0 ? "No characters yet" : "No characters match"} description={characters.length === 0 ? "Add the people, creatures and machines that carry your story." : "Try another search or project."} action={characters.length === 0 ? <Button onClick={() => setDialog({ open: true, row: null })}><Plus />Add character</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {rows.map((c) => (
            <article key={c.id} className="panel group relative flex flex-col overflow-hidden">
              <Link to="/characters/$characterId" params={{ characterId: c.id }} className="block" aria-label={`Open ${c.name}`}>
                <StudioImage src={c.portrait} alt={`Portrait of ${c.name}`} className="aspect-[3/4] w-full transition-transform duration-300 group-hover:scale-[1.02]" />
              </Link>
              <div className="absolute start-2.5 top-2.5">{c.is_demo ? <DemoBadge /> : null}</div>
              {!c.is_demo ? (
                <div className="absolute end-2.5 top-2.5">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="secondary" size="icon-sm" aria-label={`Actions for ${c.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setDialog({ open: true, row: c })}><Pencil />Edit</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => del.ask(c)}><Trash2 />Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : null}
              <div className="flex flex-1 flex-col p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="slate-id">{c.code}</span>
                  <StatusBadge status={c.status} />
                </div>
                <h2 className="mt-1.5 truncate text-sm font-semibold text-foreground">{c.name}</h2>
                <p className="truncate text-xs text-muted-foreground">{[c.role, c.age ? `${c.age} yrs` : null].filter(Boolean).join(" · ") || "No role set"}</p>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{c.description || "No description yet."}</p>
                <p className="mt-2 truncate border-t pt-2 text-xs text-muted-foreground"><span className="text-foreground">Voice:</span> {c.voice_profile || "Not set"}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <FormDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))}
        title={dialog.row ? "Edit character" : "Add character"}
        description={canCreate ? undefined : "You need a project of your own first. Create one in Projects, then add its characters."}
        fields={canCreate ? characterFields(projects) : []}
        initial={dialog.row ?? { status: "draft", project_id: projectOptions(projects)[0]?.value }}
        onSubmit={canCreate ? submit : async () => undefined}
        submitLabel={!canCreate ? "Close" : dialog.row ? "Save changes" : "Add character"}
      />
      <ConfirmDialog open={!!del.target} onOpenChange={(o) => !o && del.close()} title={`Delete ${del.target?.name ?? ""}?`} description="The character profile and its saved versions are permanently deleted."
        onConfirm={() => { if (del.target) remove.mutate({ id: del.target.id, success: "Character deleted" }); del.close(); }} />
    </>
  );
}
