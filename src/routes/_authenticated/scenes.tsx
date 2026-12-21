import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, Clock, Film, Loader2, MapPin, Pencil, Play, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormDialog, type Field, type Values } from "@/components/studio/form-dialog";
import { useStudio } from "@/components/studio/studio-context";
import { ConfirmDialog, EmptyState, Notice, PageHeader, Pill, ProjectPicker, ReadOnlyNote, StatusBadge, useActiveProject, useConfirm } from "@/components/studio/ui";
import { newSearch, useNewParam } from "@/hooks/use-new-param";
import { CAMERA_ANGLES, CAMERA_MOVES, ITEM_STATUSES, SHOT_TYPES, TIMES_OF_DAY, opts } from "@/lib/constants";
import { logActivity, savePositions, useRemove, useRows, useSave, type Row } from "@/lib/data";
import { duration, nextCode } from "@/lib/format";
import { StudioImage, uploadFile, useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/scenes")({
  validateSearch: newSearch,
  head: () => ({ meta: [{ title: "Scenes & Shots | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: ScenesPage,
});

type Scene = Row<"scenes">;
type Shot = Row<"shots">;
const NIL = "00000000-0000-0000-0000-000000000000";

function ShotPreview({ shot, readOnly, onAttach, busy }: { shot: Shot; readOnly: boolean; onAttach: (f: File | undefined) => void; busy: boolean }) {
  const video = useMediaUrl(shot.generated_video);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-4">
      {video ? (
        <video src={video} controls className="aspect-video w-full rounded-lg border bg-background" />
      ) : (
        <StudioImage src={shot.reference_image} alt={`Reference for ${shot.code}`} className="aspect-video w-full rounded-lg border" />
      )}
      <p className="text-sm text-muted-foreground">{shot.visual_description || "No visual description."}</p>
      <div>
        <p className="eyebrow">Video prompt</p>
        <p className="mt-1.5 rounded-md border bg-background p-3 font-mono text-xs leading-relaxed">{shot.video_prompt || "No prompt written yet."}</p>
      </div>
      <Notice title={video ? "This video was attached by hand." : "No generated video yet."}>
        Video generation is not connected. {readOnly ? "" : "You can attach a clip you made elsewhere so the storyboard stays complete."}
      </Notice>
      {!readOnly ? (
        <>
          <input ref={input} type="file" accept="video/*" className="hidden" aria-label="Video file" onChange={(e) => onAttach(e.target.files?.[0])} />
          <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}{video ? "Replace video" : "Attach video"}</Button>
        </>
      ) : null}
    </div>
  );
}

function ScenesPage() {
  const s = Route.useSearch();
  const qc = useQueryClient();
  const { userId } = useStudio();
  const { projects, project, setProjectId, readOnly } = useActiveProject();
  const pid = project?.id ?? NIL;
  const scenes = useRows("scenes", { eq: { project_id: pid }, order: "position", asc: true });
  const locations = useRows("locations", { eq: { project_id: pid } });
  const characters = useRows("characters", { eq: { project_id: pid } });
  const [sceneId, setSceneId] = useState<string | null>(null);
  const scene = scenes.find((x) => x.id === sceneId) ?? scenes[0] ?? null;
  const shots = useRows("shots", { eq: { scene_id: scene?.id ?? NIL }, order: "position", asc: true });
  const saveScene = useSave("scenes");
  const removeScene = useRemove("scenes", ["shots"]);
  const saveShot = useSave("shots");
  const removeShot = useRemove("shots");
  const saveJob = useSave("generation_jobs");
  const [sceneDialog, setSceneDialog] = useState<{ open: boolean; row: Scene | null }>({ open: false, row: null });
  const [shotDialog, setShotDialog] = useState<{ open: boolean; row: Shot | null }>({ open: false, row: null });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const delScene = useConfirm<Scene>();
  const delShot = useConfirm<Shot>();
  const preview = shots.find((x) => x.id === previewId) ?? null;
  useNewParam(s.new, () => { if (!readOnly && project) setSceneDialog({ open: true, row: null }); });

  if (!project) {
    return (
      <>
        <PageHeader title="Scenes & Shots" description="The storyboard of every scene." />
        <EmptyState icon={Film} title="No project yet" description="Create a project, then break its story into scenes and shots." action={<Button asChild><Link to="/projects" search={{ new: true }}>New project</Link></Button>} />
      </>
    );
  }

  const sceneFields: Field[] = [
    { name: "title", label: "Scene title", required: true, maxLength: 120 },
    { name: "description", label: "Description", type: "textarea", maxLength: 2000 },
    { name: "location_id", label: "Location", type: "select", nullable: true, options: locations.map((l) => ({ value: l.id, label: l.name })), half: true },
    { name: "time_of_day", label: "Time of day", type: "select", options: TIMES_OF_DAY, half: true },
    { name: "lighting", label: "Lighting", maxLength: 200, half: true },
    { name: "duration_sec", label: "Duration (seconds)", type: "number", required: true, min: 1, max: 7200, half: true },
    { name: "character_ids", label: "Characters", type: "multi", options: characters.map((c) => ({ value: c.id, label: c.name })) },
    { name: "script", label: "Script", type: "textarea", rows: 6, maxLength: 20000 },
    { name: "status", label: "Status", type: "select", options: opts(ITEM_STATUSES), half: true },
  ];
  const shotFields: Field[] = [
    { name: "shot_type", label: "Shot type", type: "select", options: SHOT_TYPES, half: true },
    { name: "camera_angle", label: "Camera angle", type: "select", options: CAMERA_ANGLES, half: true },
    { name: "camera_movement", label: "Camera movement", type: "select", options: CAMERA_MOVES, half: true },
    { name: "duration_sec", label: "Duration (seconds)", type: "number", required: true, min: 1, max: 600, half: true },
    { name: "visual_description", label: "Visual description", type: "textarea", required: true, maxLength: 2000 },
    { name: "video_prompt", label: "Video prompt", type: "textarea", maxLength: 4000, help: "The text a video model will receive once generation is connected." },
    { name: "reference_image", label: "Reference image", type: "image", folder: "shots" },
    { name: "status", label: "Status", type: "select", options: opts(ITEM_STATUSES), half: true },
  ];

  const reorder = async (table: "scenes" | "shots", ids: string[], index: number, dir: -1 | 1) => {
    const j = index + dir;
    const a = ids[index];
    const b = ids[j];
    if (a === undefined || b === undefined) return;
    const next = [...ids];
    next[index] = b;
    next[j] = a;
    try {
      await savePositions(table, next);
      await qc.invalidateQueries({ queryKey: [table] });
    } catch (e) {
      toast.error("Could not reorder", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const regenerate = (shot: Shot) => {
    saveJob.mutate({
      values: { project_id: project.id, scene_id: shot.scene_id, shot_id: shot.id, code: `SIM-${Date.now().toString().slice(-5)}`, kind: "video", provider: "None (demo)", status: "simulated", progress: 0 },
      opts: { success: "Demo only: a simulated job was logged in AI Generation. No video was produced because no provider is connected." },
    });
  };

  const attachVideo = async (shot: Shot, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) return void toast.error("Choose a video file");
    if (file.size > 50 * 1024 * 1024) return void toast.error("Videos must be 50 MB or smaller");
    setBusy(true);
    try {
      const path = await uploadFile(file, userId, "shots");
      await saveShot.mutateAsync({ values: { id: shot.id, generated_video: path }, opts: { success: "Video attached to shot" } });
    } catch (e) {
      toast.error("Upload failed", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(false);
    }
  };

  const total = shots.reduce((a, x) => a + x.duration_sec, 0);
  const location = locations.find((l) => l.id === scene?.location_id);

  return (
    <>
      <PageHeader
        title="Scenes & Shots"
        description="Break the script into scenes, then board every shot."
        actions={
          <>
            <ProjectPicker projects={projects} value={project.id} onChange={(id) => { setSceneId(null); setProjectId(id); }} />
            {!readOnly ? <Button onClick={() => setSceneDialog({ open: true, row: null })}><Plus />New scene</Button> : null}
          </>
        }
      />
      {readOnly ? <div className="mb-5"><ReadOnlyNote /></div> : null}

      {scenes.length === 0 || !scene ? (
        <EmptyState icon={Film} title="No scenes yet" description="Add the first scene of this project to start the storyboard." action={!readOnly ? <Button onClick={() => setSceneDialog({ open: true, row: null })}><Plus />New scene</Button> : undefined} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <ol className="space-y-2" aria-label="Scenes">
            {scenes.map((sc, i) => (
              <li key={sc.id} className={cn("panel flex items-stretch overflow-hidden transition-colors", sc.id === scene.id && "border-primary/50")}>
                <button type="button" onClick={() => setSceneId(sc.id)} aria-current={sc.id === scene.id} className="min-w-0 flex-1 p-3 text-start hover:bg-accent/40">
                  <span className="flex items-center justify-between gap-2">
                    <span className="slate-id">{String(i + 1).padStart(2, "0")} · {sc.code}</span>
                    <StatusBadge status={sc.status} />
                  </span>
                  <span className="mt-1.5 block truncate text-sm font-medium text-foreground">{sc.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{sc.time_of_day} · {duration(sc.duration_sec)}</span>
                </button>
                {!readOnly ? (
                  <span className="flex flex-col justify-center border-s px-1">
                    <Button variant="ghost" size="icon-xs" disabled={i === 0} aria-label={`Move ${sc.code} up`} onClick={() => void reorder("scenes", scenes.map((x) => x.id), i, -1)}><ArrowUp /></Button>
                    <Button variant="ghost" size="icon-xs" disabled={i === scenes.length - 1} aria-label={`Move ${sc.code} down`} onClick={() => void reorder("scenes", scenes.map((x) => x.id), i, 1)}><ArrowDown /></Button>
                  </span>
                ) : null}
              </li>
            ))}
          </ol>

          <div className="min-w-0 space-y-5">
            <section className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="slate-id">SCENE {scenes.findIndex((x) => x.id === scene.id) + 1} · {scene.code}</p>
                  <h2 className="mt-1 text-xl font-semibold">{scene.title}</h2>
                </div>
                {!readOnly ? (
                  <div className="flex flex-wrap gap-2">
                    {scene.status !== "approved" ? (
                      <Button size="sm" onClick={() => saveScene.mutate({ values: { id: scene.id, status: "approved" }, opts: { success: "Scene approved", activity: { type: "scene", message: `Scene ${scene.code} "${scene.title}" approved`, projectId: project.id } } })}><CheckCircle2 />Approve scene</Button>
                    ) : null}
                    <Button size="sm" variant="outline" onClick={() => setSceneDialog({ open: true, row: scene })}><Pencil />Edit</Button>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => delScene.ask(scene)}><Trash2 />Delete</Button>
                  </div>
                ) : null}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{scene.description || "No description yet."}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Pill><MapPin className="size-3" />{location?.name ?? "No location"}</Pill>
                <Pill><Clock className="size-3" />{scene.time_of_day} · {duration(scene.duration_sec)}</Pill>
                {scene.lighting ? <Pill>{scene.lighting}</Pill> : null}
                {scene.character_ids.map((id) => {
                  const c = characters.find((x) => x.id === id);
                  return c ? <Pill key={id} tone="info">{c.name}</Pill> : null;
                })}
              </div>
              {scene.script ? (
                <details className="mt-4 rounded-md border bg-background">
                  <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Script</summary>
                  <pre className="overflow-x-auto border-t px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">{scene.script}</pre>
                </details>
              ) : null}
            </section>

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Storyboard</h2>
                  <p className="text-xs text-muted-foreground">{shots.length} shot{shots.length === 1 ? "" : "s"} · {duration(total)} boarded</p>
                </div>
                {!readOnly ? <Button size="sm" variant="outline" onClick={() => setShotDialog({ open: true, row: null })}><Plus />Add shot</Button> : null}
              </div>
              {shots.length === 0 ? (
                <EmptyState icon={Film} title="No shots in this scene" description="Add shots to describe camera, movement and the prompt for each moment." action={!readOnly ? <Button variant="outline" onClick={() => setShotDialog({ open: true, row: null })}><Plus />Add shot</Button> : undefined} />
              ) : (
                <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {shots.map((sh, i) => (
                    <li key={sh.id} className="panel flex flex-col overflow-hidden">
                      <button type="button" className="group relative block" onClick={() => setPreviewId(sh.id)} aria-label={`Preview ${sh.code}`}>
                        <StudioImage src={sh.reference_image} alt={`Reference for ${sh.code}`} className="aspect-video w-full" />
                        <span className="absolute inset-0 flex items-center justify-center bg-background/0 opacity-0 transition group-hover:bg-background/40 group-hover:opacity-100"><Play className="size-8 text-foreground" /></span>
                        <span className="absolute start-2 top-2 rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] tracking-wider backdrop-blur-sm">{sh.code}</span>
                        <span className="absolute end-2 bottom-2 rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] backdrop-blur-sm">{sh.duration_sec}s</span>
                      </button>
                      <div className="flex flex-1 flex-col p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-foreground">{sh.shot_type}</span>
                          <StatusBadge status={sh.status} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{sh.camera_angle} · {sh.camera_movement}</p>
                        <p className="mt-2 line-clamp-2 min-h-8 text-xs text-muted-foreground">{sh.visual_description}</p>
                        {!readOnly ? (
                          <div className="mt-3 flex items-center justify-between border-t pt-2.5">
                            <span className="flex">
                              <Button variant="ghost" size="icon-xs" disabled={i === 0} aria-label={`Move ${sh.code} earlier`} onClick={() => void reorder("shots", shots.map((x) => x.id), i, -1)}><ArrowLeft className="rtl:rotate-180" /></Button>
                              <Button variant="ghost" size="icon-xs" disabled={i === shots.length - 1} aria-label={`Move ${sh.code} later`} onClick={() => void reorder("shots", shots.map((x) => x.id), i, 1)}><ArrowRight className="rtl:rotate-180" /></Button>
                            </span>
                            <span className="flex">
                              <Button variant="ghost" size="xs" onClick={() => regenerate(sh)} title="Demo only: logs a simulated job"><Sparkles />Regenerate (demo)</Button>
                              <Button variant="ghost" size="icon-xs" aria-label={`Edit ${sh.code}`} onClick={() => setShotDialog({ open: true, row: sh })}><Pencil /></Button>
                              <Button variant="ghost" size="icon-xs" aria-label={`Delete ${sh.code}`} onClick={() => delShot.ask(sh)}><Trash2 /></Button>
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      )}

      <FormDialog wide open={sceneDialog.open} onOpenChange={(o) => setSceneDialog((d) => ({ ...d, open: o }))} title={sceneDialog.row ? `Edit ${sceneDialog.row.code}` : "New scene"} fields={sceneFields}
        initial={sceneDialog.row ?? { time_of_day: "Night", duration_sec: 30, status: "draft", character_ids: [] }} submitLabel={sceneDialog.row ? "Save changes" : "Create scene"}
        onSubmit={async (values: Values) => {
          const row = sceneDialog.row;
          const saved = await saveScene.mutateAsync({
            values: row ? { id: row.id, ...values } : { ...values, project_id: project.id, code: nextCode("SC-", scenes.map((x) => x.code)), position: (scenes.at(-1)?.position ?? 0) + 1 },
            opts: { success: row ? "Scene updated" : "Scene created", ...(row ? {} : { activity: { type: "scene", message: `Scene created: ${String(values["title"])}`, projectId: project.id } }) },
          });
          setSceneId(saved.id);
        }} />
      <FormDialog wide open={shotDialog.open} onOpenChange={(o) => setShotDialog((d) => ({ ...d, open: o }))} title={shotDialog.row ? `Edit ${shotDialog.row.code}` : "Add shot"} fields={shotFields}
        initial={shotDialog.row ?? { shot_type: "Medium", camera_angle: "Eye level", camera_movement: "Static", duration_sec: 5, status: "draft" }} submitLabel={shotDialog.row ? "Save changes" : "Add shot"}
        onSubmit={async (values: Values) => {
          if (!scene) return;
          const row = shotDialog.row;
          const letter = String.fromCharCode(65 + (shots.length % 26)) + (shots.length >= 26 ? String(Math.floor(shots.length / 26)) : "");
          await saveShot.mutateAsync({
            values: row ? { id: row.id, ...values } : { ...values, scene_id: scene.id, code: `${scene.code}-${letter}`, position: (shots.at(-1)?.position ?? 0) + 1 },
            opts: { success: row ? "Shot updated" : "Shot added" },
          });
        }} />
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {preview ? (
            <>
              <DialogHeader>
                <DialogTitle>{preview.code} · {preview.shot_type}</DialogTitle>
                <DialogDescription>{preview.camera_angle} · {preview.camera_movement} · {preview.duration_sec}s</DialogDescription>
              </DialogHeader>
              <ShotPreview shot={preview} readOnly={readOnly} busy={busy} onAttach={(f) => void attachVideo(preview, f)} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={!!delScene.target} onOpenChange={(o) => !o && delScene.close()} title={`Delete ${delScene.target?.code ?? ""}?`} description="The scene and all of its shots are permanently deleted." confirmLabel="Delete scene"
        onConfirm={() => { if (delScene.target) { removeScene.mutate({ id: delScene.target.id, success: "Scene deleted" }); void logActivity("scene", `Scene deleted: ${delScene.target.title}`, project.id); } setSceneId(null); delScene.close(); }} />
      <ConfirmDialog open={!!delShot.target} onOpenChange={(o) => !o && delShot.close()} title={`Delete shot ${delShot.target?.code ?? ""}?`} description="This shot is permanently deleted."
        onConfirm={() => { if (delShot.target) removeShot.mutate({ id: delShot.target.id, success: "Shot deleted" }); delShot.close(); }} />
    </>
  );
}
