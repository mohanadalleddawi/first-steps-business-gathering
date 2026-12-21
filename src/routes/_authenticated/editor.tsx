import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Film, Pause, Play, Scissors, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState, Notice, PageHeader, Panel, ProjectPicker, StatusBadge, useActiveProject } from "@/components/studio/ui";
import { useRows } from "@/lib/data";
import { duration, fileSize } from "@/lib/format";
import { StudioImage } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/editor")({
  head: () => ({ meta: [{ title: "Video Editor | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: EditorPage,
});

const NIL = "00000000-0000-0000-0000-000000000000";
const PX_PER_SEC = 14;

function EditorPage() {
  const { projects, project, setProjectId } = useActiveProject();
  const pid = project?.id ?? NIL;
  const scenes = useRows("scenes", { eq: { project_id: pid }, order: "position", asc: true });
  const allShots = useRows("shots", { order: "position", asc: true });
  const assets = useRows("media_assets", { eq: { project_id: pid } });
  const [selected, setSelected] = useState<string | null>(null);
  const [resolution, setResolution] = useState("1920x1080");
  const [fps, setFps] = useState("24");
  const [format, setFormat] = useState("mp4");

  if (!project) {
    return (
      <>
        <PageHeader title="Video Editor" description="Assemble scenes into a cut." />
        <EmptyState icon={Scissors} title="No project yet" description="Create a project with scenes and shots to lay them out on the timeline." action={<Button asChild><Link to="/projects" search={{ new: true }}>New project</Link></Button>} />
      </>
    );
  }

  // The timeline is laid out from the project's real scenes and shots: a scene lasts as long as its shots, or its own duration when it has none.
  let cursor = 0;
  const blocks = scenes.map((sc) => {
    const shots = allShots.filter((s) => s.scene_id === sc.id);
    const length = shots.length ? shots.reduce((a, s) => a + s.duration_sec, 0) : sc.duration_sec;
    let inner = cursor;
    const shotBlocks = shots.map((s) => {
      const b = { shot: s, start: inner };
      inner += s.duration_sec;
      return b;
    });
    const block = { scene: sc, start: cursor, length, shots: shotBlocks };
    cursor += length;
    return block;
  });
  const total = cursor;
  const width = Math.max(total * PX_PER_SEC, 600);
  const current = blocks.find((b) => b.scene.id === selected) ?? blocks[0] ?? null;
  const currentShot = current?.shots[0]?.shot;
  const audio = assets.filter((a) => ["Audio", "Music", "Sound Effects"].includes(a.category));
  const ticks = Array.from({ length: Math.floor(total / 10) + 1 }, (_, i) => i * 10);

  const Disabled = ({ children, label }: { children: React.ReactNode; label: string }) => (
    <Tooltip>
      <TooltipTrigger asChild><span tabIndex={0}>{children}</span></TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );

  return (
    <TooltipProvider>
      <PageHeader title="Video Editor" description="An initial editing interface. The timeline shows your real scenes and shots." actions={<ProjectPicker projects={projects} value={project.id} onChange={(id) => { setSelected(null); setProjectId(id); }} />} />
      <Notice tone="warning" className="mb-5" title="Interface preview: playback, cutting and rendering are not available yet.">
        This screen is waiting for the FFmpeg rendering integration. You can inspect the layout of a cut here; clips cannot be trimmed, played or exported until that engine is connected.
      </Notice>

      <div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)_280px]">
        <Panel title="Media assets" description={`${assets.length} in this project`} bodyClassName="p-2">
          {assets.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">No files linked to this project. Link them in the Media Library.</p>
          ) : (
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {assets.map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 rounded-md p-1.5">
                  {a.mime_type.startsWith("image/") ? <StudioImage src={a.path} alt="" className="h-9 w-14 shrink-0 rounded" /> : <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded bg-muted"><Film className="size-4 text-muted-foreground" /></span>}
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium">{a.name}</span>
                    <span className="block text-[11px] text-muted-foreground">{a.category} · {fileSize(a.size_bytes)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <section className="panel flex min-w-0 flex-col overflow-hidden">
          <div className="relative flex aspect-video items-center justify-center bg-background">
            {currentShot?.reference_image ? <StudioImage src={currentShot.reference_image} alt={`Reference frame of ${current?.scene.code ?? "scene"}`} className="size-full" /> : <p className="px-6 text-center text-sm text-muted-foreground">{current ? "This scene has no reference frame yet." : "Add scenes to this project to see them here."}</p>}
            <span className="absolute start-3 top-3 rounded bg-background/80 px-2 py-1 font-mono text-[10px] tracking-wider backdrop-blur-sm">REFERENCE FRAME · NOT A RENDER</span>
            {current ? <span className="absolute end-3 bottom-3 rounded bg-background/80 px-2 py-1 font-mono text-[10px] backdrop-blur-sm">{current.scene.code} · {duration(current.length)}</span> : null}
          </div>
          <div className="flex items-center justify-center gap-1 border-t px-4 py-2.5">
            <Disabled label="Playback needs the rendering engine"><Button variant="ghost" size="icon-sm" disabled aria-label="Previous"><SkipBack /></Button></Disabled>
            <Disabled label="Playback needs the rendering engine"><Button variant="secondary" size="icon" disabled aria-label="Play"><Play /></Button></Disabled>
            <Disabled label="Playback needs the rendering engine"><Button variant="ghost" size="icon-sm" disabled aria-label="Pause"><Pause /></Button></Disabled>
            <Disabled label="Playback needs the rendering engine"><Button variant="ghost" size="icon-sm" disabled aria-label="Next"><SkipForward /></Button></Disabled>
            <span className="ms-3 font-mono text-xs text-muted-foreground">00:00 / {String(Math.floor(total / 60)).padStart(2, "0")}:{String(total % 60).padStart(2, "0")}</span>
          </div>
        </section>

        <div className="space-y-5">
          <Panel title="Scene list" bodyClassName="p-2">
            {blocks.length === 0 ? <p className="px-3 py-6 text-center text-xs text-muted-foreground">No scenes yet.</p> : (
              <ul className="max-h-48 space-y-0.5 overflow-y-auto">
                {blocks.map((b) => (
                  <li key={b.scene.id}>
                    <button type="button" onClick={() => setSelected(b.scene.id)} className={cn("flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs hover:bg-accent", current?.scene.id === b.scene.id && "bg-accent")}>
                      <span className="min-w-0 truncate"><span className="slate-id me-1.5">{b.scene.code}</span>{b.scene.title}</span>
                      <StatusBadge status={b.scene.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Export settings">
            <div className="space-y-3">
              {([["Resolution", resolution, setResolution, ["1920x1080", "3840x2160", "1080x1920", "1280x720"]], ["Frame rate", fps, setFps, ["24", "25", "30", "60"]], ["Format", format, setFormat, ["mp4", "mov", "webm"]]] as const).map(([label, value, setter, options]) => (
                <div key={label} className="grid grid-cols-[1fr_1.2fr] items-center gap-2">
                  <Label className="text-xs text-muted-foreground">{label}</Label>
                  <Select value={value} onValueChange={setter}>
                    <SelectTrigger className="h-8" aria-label={label}><SelectValue /></SelectTrigger>
                    <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{label === "Frame rate" ? `${o} fps` : o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ))}
              <Button className="w-full" disabled>Export unavailable</Button>
              <p className="text-xs text-muted-foreground">Export is switched off until FFmpeg rendering is integrated. These settings are not saved.</p>
            </div>
          </Panel>
        </div>
      </div>

      <Panel className="mt-5" title="Timeline" description={`${scenes.length} scenes · ${duration(total)}`} bodyClassName="p-0">
        {blocks.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">The timeline fills in as you add scenes and shots in Scenes & Shots.</p>
        ) : (
          <div className="grid grid-cols-[88px_minmax(0,1fr)]" dir="ltr">
            <div className="border-e text-xs text-muted-foreground">
              <div className="h-7 border-b" />
              {["Scenes", "Video", "Audio", "Subtitles"].map((t) => <div key={t} className="flex h-12 items-center border-b px-3 last:border-b-0">{t}</div>)}
            </div>
            <div className="overflow-x-auto">
              <div style={{ width }} className="relative">
                <div className="relative h-7 border-b">
                  {ticks.map((t) => <span key={t} className="absolute top-0 h-full border-s ps-1 font-mono text-[10px] leading-7 text-muted-foreground" style={{ left: t * PX_PER_SEC }}>{t}s</span>)}
                </div>
                <div className="relative h-12 border-b">
                  {blocks.map((b) => (
                    <button key={b.scene.id} type="button" onClick={() => setSelected(b.scene.id)} title={`${b.scene.code} · ${b.scene.title}`}
                      className={cn("absolute top-1.5 h-9 truncate rounded border px-2 text-start text-[11px] font-medium transition-colors", current?.scene.id === b.scene.id ? "border-primary bg-primary/20 text-foreground" : "border-border bg-surface-raised text-muted-foreground hover:text-foreground")}
                      style={{ left: b.start * PX_PER_SEC + 1, width: b.length * PX_PER_SEC - 2 }}>{b.scene.code} {b.scene.title}</button>
                  ))}
                </div>
                <div className="relative h-12 border-b">
                  {blocks.flatMap((b) => b.shots).map(({ shot, start }) => (
                    <span key={shot.id} title={`${shot.code} · ${shot.shot_type}`} className="absolute top-1.5 flex h-9 items-center overflow-hidden rounded border border-info/30 bg-info/10 px-1.5 font-mono text-[10px] text-info" style={{ left: start * PX_PER_SEC + 1, width: shot.duration_sec * PX_PER_SEC - 2 }}>{shot.code.split("-").at(-1)}</span>
                  ))}
                  {blocks.every((b) => b.shots.length === 0) ? <span className="absolute inset-0 flex items-center px-3 text-xs text-muted-foreground">No shots boarded yet.</span> : null}
                </div>
                <div className="relative flex h-12 items-center border-b px-3 text-xs text-muted-foreground">
                  {audio.length > 0 ? `${audio.length} audio file${audio.length === 1 ? "" : "s"} linked to this project. Placement on the timeline arrives with the rendering engine.` : "Empty. Voice, music and effects are placed here once audio generation and rendering are connected."}
                </div>
                <div className="relative h-12">
                  {blocks.filter((b) => b.scene.script.trim()).map((b) => (
                    <span key={b.scene.id} title="Dialogue taken from the scene script" className="absolute top-2.5 flex h-7 items-center truncate rounded border border-dashed px-2 text-[10px] text-muted-foreground" style={{ left: b.start * PX_PER_SEC + 1, width: b.length * PX_PER_SEC - 2 }}>Dialogue · {b.scene.code}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>
    </TooltipProvider>
  );
}
