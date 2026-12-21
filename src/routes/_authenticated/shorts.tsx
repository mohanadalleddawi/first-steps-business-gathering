import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Pencil, Plus, Send, Smartphone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { projectOptions } from "@/components/studio/entity-forms";
import { FormDialog, type Field, type Values } from "@/components/studio/form-dialog";
import { ConfirmDialog, DemoBadge, EmptyState, Notice, PageHeader, StatusBadge, useConfirm } from "@/components/studio/ui";
import { newSearch, useNewParam } from "@/hooks/use-new-param";
import { SHORT_STATUSES, opts } from "@/lib/constants";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { duration } from "@/lib/format";
import { StudioImage } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/shorts")({
  validateSearch: newSearch,
  head: () => ({ meta: [{ title: "Shorts Studio | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: ShortsPage,
});

type Short = Row<"shorts">;

function ShortsPage() {
  const s = Route.useSearch();
  const navigate = useNavigate();
  const shorts = useRows("shorts");
  const projects = useRows("projects");
  const scenes = useRows("scenes", { order: "position", asc: true });
  const save = useSave("shorts");
  const remove = useRemove("shorts", ["publish_posts"]);
  const savePost = useSave("publish_posts");
  const [dialog, setDialog] = useState<{ open: boolean; row: Short | null }>({ open: false, row: null });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const del = useConfirm<Short>();
  const preview = shorts.find((x) => x.id === previewId) ?? null;
  useNewParam(s.new, () => setDialog({ open: true, row: null }));

  const own = projects.filter((p) => !p.is_demo);
  const fields: Field[] = [
    { name: "title", label: "Title", required: true, maxLength: 100 },
    { name: "caption", label: "Caption", type: "textarea", maxLength: 2200 },
    { name: "project_id", label: "Source project", type: "select", nullable: true, options: projectOptions(projects), half: true },
    { name: "scene_id", label: "Source scene", type: "select", nullable: true, half: true, options: scenes.filter((x) => own.some((p) => p.id === x.project_id)).map((x) => ({ value: x.id, label: `${x.code} · ${x.title}` })) },
    { name: "duration_sec", label: "Duration (seconds)", type: "number", required: true, min: 1, max: 180, half: true, help: "Shorts run up to 3 minutes." },
    { name: "status", label: "Publishing status", type: "select", options: opts(SHORT_STATUSES), half: true },
    { name: "thumbnail", label: "Vertical cover", type: "image", folder: "shorts" },
  ];

  const submit = async (values: Values) => {
    const scene = scenes.find((x) => x.id === values["scene_id"]);
    await save.mutateAsync({
      values: { ...(dialog.row ? { id: dialog.row.id } : {}), ...values, ...(scene && !values["project_id"] ? { project_id: scene.project_id } : {}) },
      opts: { success: dialog.row ? "Short updated" : "Short created" },
    });
  };

  const toPublishing = async (sh: Short) => {
    await savePost.mutateAsync({
      values: { platform: "YouTube Shorts", title: sh.title, description: sh.caption, thumbnail: sh.thumbnail, short_id: sh.id, project_id: sh.project_id, status: "draft" },
      opts: { success: "Draft post created in Publishing" },
    });
    void navigate({ to: "/publishing" });
  };

  return (
    <>
      <PageHeader title="Shorts Studio" description="Vertical cuts for Shorts, Reels and TikTok." actions={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />New short</Button>} />
      <Notice className="mb-5" title="Shorts are records for now.">A short stores its title, caption, source and cover. Cutting the actual vertical video arrives with the rendering engine.</Notice>

      {shorts.length === 0 ? (
        <EmptyState icon={Smartphone} title="No shorts yet" description="Plan a vertical cut from one of your scenes." action={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />New short</Button>} />
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {shorts.map((sh) => {
            const project = projects.find((p) => p.id === sh.project_id);
            const scene = scenes.find((x) => x.id === sh.scene_id);
            return (
              <li key={sh.id} className="panel flex flex-col overflow-hidden">
                <button type="button" className="relative block" onClick={() => setPreviewId(sh.id)} aria-label={`Preview ${sh.title}`}>
                  <StudioImage src={sh.thumbnail} alt={`${sh.title} cover`} className="aspect-[9/16] w-full" />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-background/95 to-transparent p-3 pt-10 text-start">
                    <span className="block truncate text-sm font-semibold text-foreground">{sh.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{sh.caption || "No caption"}</span>
                  </span>
                  <span className="absolute start-2 top-2 flex gap-1.5">{sh.is_demo ? <DemoBadge /> : null}</span>
                  <span className="absolute end-2 top-2 rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] backdrop-blur-sm">9:16 · {duration(sh.duration_sec)}</span>
                </button>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <StatusBadge status={sh.status} />
                  <p className="truncate text-xs text-muted-foreground">{project?.name ?? "No project"}{scene ? ` · ${scene.code}` : ""}</p>
                  {!sh.is_demo ? (
                    <div className="mt-auto flex items-center justify-between border-t pt-2">
                      <Button variant="ghost" size="xs" onClick={() => void toPublishing(sh)}><Send />Create post</Button>
                      <span className="flex">
                        <Button variant="ghost" size="icon-xs" aria-label={`Edit ${sh.title}`} onClick={() => setDialog({ open: true, row: sh })}><Pencil /></Button>
                        <Button variant="ghost" size="icon-xs" aria-label={`Delete ${sh.title}`} onClick={() => del.ask(sh)}><Trash2 /></Button>
                      </span>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="sm:max-w-sm">
          {preview ? (
            <>
              <DialogHeader>
                <DialogTitle>{preview.title}</DialogTitle>
                <DialogDescription>Vertical 9:16 preview of the cover. No video is attached yet.</DialogDescription>
              </DialogHeader>
              <div className="mx-auto w-56 overflow-hidden rounded-2xl border-4 border-border">
                <StudioImage src={preview.thumbnail} alt={`${preview.title} cover`} className="aspect-[9/16] w-full" />
              </div>
              <p className="text-center text-sm text-muted-foreground">{preview.caption || "No caption"}</p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <FormDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} title={dialog.row ? "Edit short" : "New short"} fields={fields} initial={dialog.row ?? { duration_sec: 30, status: "draft" }} onSubmit={submit} submitLabel={dialog.row ? "Save changes" : "Create short"} />
      <ConfirmDialog open={!!del.target} onOpenChange={(o) => !o && del.close()} title={`Delete "${del.target?.title ?? ""}"?`} description="The short is permanently deleted. Posts created from it are kept."
        onConfirm={() => { if (del.target) remove.mutate({ id: del.target.id, success: "Short deleted" }); del.close(); }} />
    </>
  );
}
