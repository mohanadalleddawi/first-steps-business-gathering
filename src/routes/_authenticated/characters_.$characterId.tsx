import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, History, ImagePlus, Loader2, Pencil, RotateCcw, Trash2, UserX, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { characterFields } from "@/components/studio/entity-forms";
import { FormDialog } from "@/components/studio/form-dialog";
import { useStudio } from "@/components/studio/studio-context";
import { ConfirmDialog, DemoBadge, EmptyState, Panel, Pill, StatusBadge } from "@/components/studio/ui";
import { saveVersion, useRemove, useRows, useSave } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { StudioImage, removeFile, uploadFile } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/characters_/$characterId")({
  head: () => ({ meta: [{ title: "Character profile | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: CharacterDetail,
});

const SNAPSHOT_KEYS = ["name", "age", "role", "description", "traits", "voice_profile", "status", "portrait"] as const;

function CharacterDetail() {
  const { characterId } = Route.useParams();
  const { userId } = useStudio();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const c = useRows("characters", { eq: { id: characterId } })[0];
  const projects = useRows("projects");
  const versions = useRows("versions", { eq: { entity_type: "character", entity_id: characterId }, order: "version" });
  const scenes = useRows("scenes", { eq: { project_id: c?.project_id ?? "00000000-0000-0000-0000-000000000000" }, order: "position", asc: true });
  const save = useSave("characters");
  const remove = useRemove("characters");
  const [edit, setEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  if (!c) {
    return <EmptyState icon={UserX} title="Character not found" description="It may have been deleted, or it belongs to another account." action={<Button asChild variant="outline"><Link to="/characters">Back to characters</Link></Button>} />;
  }
  const readOnly = c.is_demo;
  const project = projects.find((p) => p.id === c.project_id);
  const appearsIn = scenes.filter((s) => s.character_ids.includes(c.id));

  const addImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") && f.size <= 10 * 1024 * 1024);
    if (list.length < files.length) toast.warning("Some files were skipped: only images up to 10 MB are accepted.");
    if (c.reference_images.length + list.length > 24) return void toast.error("A character can hold up to 24 reference images.");
    setBusy(true);
    try {
      const paths = await Promise.all(list.map((f) => uploadFile(f, userId, "characters")));
      await save.mutateAsync({ values: { id: c.id, reference_images: [...c.reference_images, ...paths] }, opts: { success: `${paths.length} reference image${paths.length === 1 ? "" : "s"} added` } });
    } catch (e) {
      toast.error("Upload failed", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const removeImage = async (path: string) => {
    await save.mutateAsync({ values: { id: c.id, reference_images: c.reference_images.filter((p) => p !== path) }, opts: { success: "Reference image removed" } });
    await removeFile(path);
  };

  const snapshot = async () => {
    const next = c.version + 1;
    await saveVersion("character", c.id, c.version, Object.fromEntries(SNAPSHOT_KEYS.map((k) => [k, c[k]])), "");
    await save.mutateAsync({ values: { id: c.id, version: next }, opts: { success: `Version ${c.version} saved. Now working on version ${next}.` } });
    void qc.invalidateQueries({ queryKey: ["versions"] });
  };

  const info: [string, string][] = [
    ["Character ID", c.code], ["Project", project?.name ?? "—"], ["Role", c.role || "—"], ["Age", c.age ? String(c.age) : "—"],
    ["Personality", c.traits || "—"], ["Voice profile", c.voice_profile || "—"],
  ];

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ms-2"><Link to="/characters"><ArrowLeft className="rtl:rotate-180" />All characters</Link></Button>
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="panel overflow-hidden">
            <StudioImage src={c.portrait} alt={`Portrait of ${c.name}`} className="aspect-[3/4] w-full" priority />
          </div>
          {!readOnly ? (
            <div className="flex gap-2">
              <Button className="flex-1" variant="outline" onClick={() => setEdit(true)}><Pencil />Edit profile</Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label="Delete character" onClick={() => setConfirmDelete(true)}><Trash2 /></Button>
            </div>
          ) : null}
        </div>

        <div className="min-w-0 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="slate-id">{c.code}</span>
              <StatusBadge status={c.status} />
              <Pill>v{c.version}</Pill>
              {c.is_demo ? <DemoBadge /> : null}
            </div>
            <h1 className="mt-2 text-3xl font-semibold">{c.name}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{c.description || "No description yet."}</p>
          </div>

          <Panel title="Profile">
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {info.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-dashed pb-2 text-sm">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 truncate text-end font-medium text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel
            title="Reference gallery"
            description={`${c.reference_images.length} image${c.reference_images.length === 1 ? "" : "s"}`}
            action={!readOnly ? (
              <>
                <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" aria-label="Reference image files" onChange={(e) => void addImages(e.target.files)} />
                <Button size="sm" variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}Upload references</Button>
              </>
            ) : undefined}
          >
            {c.reference_images.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No reference images yet. Upload stills that define how this character looks.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {c.reference_images.map((path) => (
                  <li key={path} className="group relative overflow-hidden rounded-md border">
                    <button type="button" className="block w-full" onClick={() => setPreview(path)} aria-label="Preview reference image">
                      <StudioImage src={path} alt={`Reference for ${c.name}`} className="aspect-square w-full" />
                    </button>
                    {!readOnly ? (
                      <Button variant="secondary" size="icon-xs" className="absolute end-1.5 top-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100" aria-label="Remove reference image" onClick={() => void removeImage(path)}><X /></Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Versions" description="Snapshots of this profile" action={!readOnly ? <Button size="sm" variant="outline" onClick={() => void snapshot()}><History />Save version</Button> : undefined}>
              {versions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No saved versions yet. Save one before a big redesign so you can go back.</p>
              ) : (
                <ul className="space-y-2">
                  {versions.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
                      <span className="text-sm"><span className="font-medium">Version {v.version}</span> <span className="text-muted-foreground">· {dateTime(v.created_at)}</span></span>
                      {!readOnly ? (
                        <Button variant="ghost" size="xs" onClick={() => {
                          const snap = (v.snapshot ?? {}) as Record<string, unknown>;
                          save.mutate({ values: { id: c.id, ...Object.fromEntries(SNAPSHOT_KEYS.filter((k) => k in snap).map((k) => [k, snap[k]])) }, opts: { success: `Restored version ${v.version}` } });
                        }}><RotateCcw />Restore</Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Appears in" description="Scenes that list this character">
              {appearsIn.length === 0 ? (
                <p className="text-sm text-muted-foreground">Not assigned to any scene yet.</p>
              ) : (
                <ul className="space-y-2">
                  {appearsIn.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate"><span className="slate-id me-2">{s.code}</span>{s.title}</span>
                      <StatusBadge status={s.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>

      <FormDialog open={edit} onOpenChange={setEdit} title="Edit character" fields={characterFields(projects)} initial={c} submitLabel="Save changes"
        onSubmit={(values) => save.mutateAsync({ values: { id: c.id, ...values }, opts: { success: "Character updated", activity: { type: "character", message: `Character updated: ${String(values["name"])}`, projectId: c.project_id } } })} />
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title={`Delete ${c.name}?`} description="The character profile and its saved versions are permanently deleted."
        onConfirm={() => remove.mutate({ id: c.id, success: "Character deleted" }, { onSuccess: () => void navigate({ to: "/characters" }) })} />
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">Reference image preview</DialogTitle>
          <StudioImage src={preview} alt={`Reference for ${c.name}`} className="max-h-[80vh] w-full rounded object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
}
