import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileAudio, FileText, FileVideo, Images, Loader2, Music, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStudio } from "@/components/studio/studio-context";
import { ConfirmDialog, DemoBadge, EmptyState, PageHeader, useConfirm } from "@/components/studio/ui";
import { MEDIA_CATEGORIES } from "@/lib/constants";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { dateTime, fileSize } from "@/lib/format";
import { StudioImage, removeFile, uploadFile, useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/media")({
  head: () => ({ meta: [{ title: "Media Library | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: MediaPage,
});

type Asset = Row<"media_assets">;
const NONE = "__none__";
const MAX = 50 * 1024 * 1024;

const categoryFor = (file: File) =>
  file.type.startsWith("image/") ? "Images" : file.type.startsWith("video/") ? "Videos" : file.type.startsWith("audio/") ? "Audio" : "Scripts";
const isImage = (a: Asset) => a.mime_type.startsWith("image/");

function Thumb({ asset, className }: { asset: Asset; className?: string }) {
  if (isImage(asset)) return <StudioImage src={asset.path} alt={asset.name} className={className} />;
  const Icon = asset.mime_type.startsWith("video/") ? FileVideo : asset.mime_type.startsWith("audio/") ? (asset.category === "Music" ? Music : FileAudio) : FileText;
  return <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}><Icon className="size-8" /></div>;
}

function Preview({ asset }: { asset: Asset }) {
  const url = useMediaUrl(asset.path);
  if (isImage(asset)) return <StudioImage src={asset.path} alt={asset.name} className="max-h-[50vh] w-full rounded-lg border object-contain" />;
  if (!url) return <div className="flex h-40 items-center justify-center rounded-lg border"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>;
  if (asset.mime_type.startsWith("video/")) return <video src={url} controls className="max-h-[50vh] w-full rounded-lg border bg-background" />;
  if (asset.mime_type.startsWith("audio/")) return <audio src={url} controls className="w-full" />;
  return <div className="flex h-32 items-center justify-center rounded-lg border text-sm text-muted-foreground">No preview for this file type. Download it to open.</div>;
}

function MediaPage() {
  const { userId } = useStudio();
  const assets = useRows("media_assets");
  const projects = useRows("projects");
  const scenes = useRows("scenes");
  const save = useSave("media_assets");
  const remove = useRemove("media_assets");
  const [category, setCategory] = useState("All Assets");
  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [openId, setOpenId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const del = useConfirm<Asset>();
  const input = useRef<HTMLInputElement>(null);
  const open = assets.find((a) => a.id === openId) ?? null;
  const openUrl = useMediaUrl(open?.path);
  const ownProjects = projects.filter((p) => !p.is_demo);

  const rows = assets
    .filter((a) => category === "All Assets" || a.category === category)
    .filter((a) => projectFilter === "all" || (projectFilter === NONE ? !a.project_id : a.project_id === projectFilter))
    .filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "size" ? b.size_bytes - a.size_bytes : sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const tooBig = list.filter((f) => f.size > MAX);
    if (tooBig.length) toast.warning(`${tooBig.length} file${tooBig.length === 1 ? " was" : "s were"} skipped: the limit is 50 MB per file.`);
    const ok = list.filter((f) => f.size <= MAX && f.size > 0);
    if (ok.length === 0) return;
    setUploading(true);
    let done = 0;
    for (const file of ok) {
      try {
        const path = await uploadFile(file, userId, "library");
        await save.mutateAsync({
          values: { name: file.name.slice(0, 200), category: category !== "All Assets" ? category : categoryFor(file), mime_type: file.type || "application/octet-stream", size_bytes: file.size, path, project_id: projectFilter !== "all" && projectFilter !== NONE && ownProjects.some((p) => p.id === projectFilter) ? projectFilter : null },
          opts: { silent: true },
        });
        done += 1;
      } catch (e) {
        toast.error(`Could not upload ${file.name}`, { description: e instanceof Error ? e.message : undefined });
      }
    }
    setUploading(false);
    if (input.current) input.current.value = "";
    if (done > 0) toast.success(`${done} file${done === 1 ? "" : "s"} uploaded`);
  };

  const download = async (asset: Asset, url: string | null) => {
    if (!url) return;
    setDownloading(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("The file could not be fetched");
      const blobUrl = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = asset.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (e) {
      toast.error("Download failed", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setDownloading(false);
    }
  };

  const total = assets.filter((a) => !a.is_demo).reduce((s, a) => s + a.size_bytes, 0);

  return (
    <>
      <PageHeader
        title="Media Library"
        description={`Every image, clip, sound and script. Your uploads use ${fileSize(total)}.`}
        actions={
          <>
            <input ref={input} type="file" multiple className="hidden" aria-label="Files to upload" onChange={(e) => void upload(e.target.files)} />
            <Button disabled={uploading} onClick={() => input.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}Upload files</Button>
          </>
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b pb-px" role="tablist" aria-label="Asset categories">
        {["All Assets", ...MEDIA_CATEGORIES].map((c) => (
          <button key={c} role="tab" aria-selected={c === category} onClick={() => setCategory(c)}
            className={cn("shrink-0 border-b-2 px-3 py-2 text-sm transition-colors", c === category ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {c}
            <span className="ms-1.5 text-xs text-muted-foreground">{c === "All Assets" ? assets.length : assets.filter((a) => a.category === c).length}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="ps-8" placeholder="Search files" aria-label="Search files" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-56" aria-label="Filter by project"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            <SelectItem value={NONE}>Not linked to a project</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-40" aria-label="Sort"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="name">Name A–Z</SelectItem><SelectItem value="size">Largest first</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Images} title={assets.length === 0 ? "The library is empty" : "No files match"} description={assets.length === 0 ? "Upload images, video, audio or scripts to keep everything for a production in one place." : "Try another category, project or search."} action={<Button variant="outline" disabled={uploading} onClick={() => input.current?.click()}><Upload />Upload files</Button>} />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {rows.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setOpenId(a.id)} className="panel group block w-full overflow-hidden text-start transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
                <span className="relative block">
                  <Thumb asset={a} className="aspect-square w-full" />
                  {a.is_demo ? <DemoBadge className="absolute start-2 top-2" /> : null}
                </span>
                <span className="block p-2.5">
                  <span className="block truncate text-xs font-medium text-foreground">{a.name}</span>
                  <span className="mt-0.5 flex justify-between text-[11px] text-muted-foreground"><span>{a.category}</span><span>{fileSize(a.size_bytes)}</span></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle className="truncate pe-6">{open.name}</DialogTitle>
                <DialogDescription>{open.is_demo ? "Demo asset. View only." : "Preview, details and links to a project and scene."}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <Preview asset={open} />
                <div className="space-y-4">
                  <dl className="space-y-2 text-sm">
                    {[["Type", open.mime_type || "Unknown"], ["Size", fileSize(open.size_bytes)], ["Added", dateTime(open.created_at)]].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 border-b border-dashed pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 truncate font-medium">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select value={open.category} disabled={open.is_demo} onValueChange={(v) => save.mutate({ values: { id: open.id, category: v }, opts: { success: "Category updated" } })}>
                      <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
                      <SelectContent>{MEDIA_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Project</Label>
                    <Select value={open.project_id ?? NONE} disabled={open.is_demo} onValueChange={(v) => save.mutate({ values: { id: open.id, project_id: v === NONE ? null : v, scene_id: null }, opts: { success: v === NONE ? "Unlinked from project" : "Linked to project" } })}>
                      <SelectTrigger aria-label="Project"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>None</SelectItem>
                        {(open.is_demo ? projects : ownProjects).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Scene</Label>
                    <Select value={open.scene_id ?? NONE} disabled={open.is_demo || !open.project_id} onValueChange={(v) => save.mutate({ values: { id: open.id, scene_id: v === NONE ? null : v }, opts: { success: v === NONE ? "Unlinked from scene" : "Linked to scene" } })}>
                      <SelectTrigger aria-label="Scene"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>None</SelectItem>
                        {scenes.filter((s) => s.project_id === open.project_id).map((s) => <SelectItem key={s.id} value={s.id}>{s.code} · {s.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {!open.project_id && !open.is_demo ? <p className="text-xs text-muted-foreground">Link a project first to choose one of its scenes.</p> : null}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button variant="outline" className="flex-1" disabled={!openUrl || downloading} onClick={() => void download(open, openUrl)}>{downloading ? <Loader2 className="animate-spin" /> : <Download />}Download</Button>
                    {!open.is_demo ? <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => del.ask(open)}><Trash2 />Delete</Button> : null}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!del.target} onOpenChange={(o) => !o && del.close()} title={`Delete "${del.target?.name ?? ""}"?`} description="The file is permanently removed from the library and from storage."
        onConfirm={() => {
          const target = del.target;
          if (target) remove.mutate({ id: target.id, success: "File deleted" }, { onSuccess: () => void removeFile(target.path) });
          setOpenId(null);
          del.close();
        }} />
    </>
  );
}
