import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, Download, History, RotateCcw, Save, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { logActivity, saveVersion, useRows, useSave, type Row } from "@/lib/data";
import { dateTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RichEditor, toPlainText } from "./rich-editor";
import { EmptyState, PageHeader, Pill, ProjectPicker, ReadOnlyNote, StatusBadge, useActiveProject } from "./ui";

export type Section = { key: string; label: string; hint: string; mono?: boolean };
type Doc = Row<"documents">;

export function DocumentStudio({ kind, title, description, sections, exportLabel, approveAllLabel }: {
  kind: "story" | "bible";
  title: string;
  description: string;
  sections: Section[];
  exportLabel: string;
  approveAllLabel: string;
}) {
  const qc = useQueryClient();
  const { projects, project, setProjectId, readOnly } = useActiveProject();
  const docs = useRows("documents", { eq: { project_id: project?.id ?? "00000000-0000-0000-0000-000000000000", kind } });
  const save = useSave("documents");
  const [active, setActive] = useState(sections[0]?.key ?? "");
  const [draft, setDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [regenOpen, setRegenOpen] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  // Text restored from an earlier version, shown in the editor until it is saved or the section changes.
  const [restored, setRestored] = useState<string | null>(null);

  const section = sections.find((s) => s.key === active) ?? sections[0];
  const doc: Doc | undefined = docs.find((d) => d.section === active);
  const versions = useRows("versions", { eq: { entity_type: "document", entity_id: doc?.id ?? "00000000-0000-0000-0000-000000000000" }, order: "version" });
  const docKey = `${project?.id ?? "none"}:${active}:${loadKey}`;

  // Load the stored text whenever another project or section is opened.
  useEffect(() => {
    setDraft(restored ?? doc?.content ?? "");
    setDirty(restored !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, active, loadKey]);

  const words = useMemo(() => (draft ? toPlainText(draft).split(/\s+/).filter(Boolean).length : 0), [draft]);

  if (!project || !section) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <EmptyState icon={BookOpen} title="No project to write for yet" description="Create a project first. Its story and Production Bible live here." />
      </>
    );
  }

  const persist = async (status?: string, note = "") => {
    if (draft.length > 200000) return void toast.error("This section is too long to save. Shorten it and try again.");
    const version = (doc?.version ?? 0) + (dirty || !doc ? 1 : 0);
    const row = await save.mutateAsync({
      values: {
        ...(doc ? { id: doc.id } : { project_id: project.id, kind, section: active }),
        content: draft,
        version: Math.max(version, 1),
        status: status ?? (doc?.status === "approved" && dirty ? "draft" : (doc?.status ?? "draft")),
      },
      opts: { success: status === "approved" ? `${section.label} approved` : status === "in_review" ? "Sent for review" : `Draft saved as version ${Math.max(version, 1)}` },
    });
    if (dirty || !doc) await saveVersion("document", row.id, row.version, { content: draft }, note);
    await logActivity("script", `${section.label} ${status === "approved" ? "approved" : "updated"} (${project.name})`, project.id);
    void qc.invalidateQueries({ queryKey: ["versions"] });
    void qc.invalidateQueries({ queryKey: ["activity_log"] });
    setDirty(false);
    setRestored(null);
  };

  const approveAll = async () => {
    const pending = docs.filter((d) => d.status !== "approved" && d.content.trim().length > 0);
    if (dirty) await persist();
    for (const d of pending) await save.mutateAsync({ values: { id: d.id, status: "approved" }, opts: { silent: true } });
    await logActivity("script", `${approveAllLabel}: ${project.name}`, project.id);
    toast.success(pending.length > 0 ? `${pending.length} section${pending.length === 1 ? "" : "s"} approved` : "Every written section is already approved");
  };

  const exportAll = () => {
    const text = sections
      .map((s) => {
        const d = s.key === active ? draft : (docs.find((x) => x.section === s.key)?.content ?? "");
        return `${s.label.toUpperCase()}\n${"=".repeat(s.label.length)}\n\n${d ? toPlainText(d) : "(empty)"}\n`;
      })
      .join("\n\n");
    const blob = new Blob([`${project.name}\n\n${text}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/[^\w-]+/g, "-").toLowerCase()}-${kind}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Text file downloaded");
  };

  const switchTo = (key: string) => {
    if (dirty && !window.confirm("You have unsaved changes in this section. Leave without saving?")) return;
    setRestored(null);
    setActive(key);
  };

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <ProjectPicker projects={projects} value={project.id} onChange={(id) => { if (!dirty || window.confirm("Leave without saving your changes?")) { setRestored(null); setProjectId(id); } }} />
            <Button variant="outline" onClick={exportAll}><Download />{exportLabel}</Button>
            {!readOnly ? <Button variant="outline" onClick={() => void approveAll()}><CheckCircle2 />{approveAllLabel}</Button> : null}
          </>
        }
      />
      {readOnly ? <div className="mb-5"><ReadOnlyNote /></div> : null}

      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="panel h-fit p-2">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {sections.map((s) => {
              const d = docs.find((x) => x.section === s.key);
              return (
                <li key={s.key} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => switchTo(s.key)}
                    aria-current={s.key === active}
                    className={cn("flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-start text-sm transition-colors hover:bg-accent", s.key === active ? "bg-accent font-medium text-foreground" : "text-muted-foreground")}
                  >
                    <span className="truncate">{s.label}</span>
                    <span className={cn("size-2 shrink-0 rounded-full", d?.status === "approved" ? "bg-success" : d?.status === "in_review" ? "bg-warning" : d?.content ? "bg-info" : "bg-muted-foreground/30")} title={d?.status ?? "empty"} />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{section.label}</h2>
                <StatusBadge status={doc?.status ?? "draft"} />
                <Pill>v{doc?.version ?? 0}</Pill>
                {dirty ? <Pill tone="warning">Unsaved changes</Pill> : null}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">{section.hint}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}><History />Version history</Button>
              {!readOnly ? (
                <>
                  <Button variant="ghost" size="sm" onClick={() => setRegenOpen(true)}><Sparkles />Regenerate (demo)</Button>
                  <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => void persist("in_review")}><Send />Send for review</Button>
                  <Button variant="outline" size="sm" disabled={save.isPending || (!draft.trim() && !doc)} onClick={() => void persist("approved")}><CheckCircle2 />Approve</Button>
                  <Button size="sm" disabled={save.isPending || !dirty} onClick={() => void persist()}><Save />Save draft</Button>
                </>
              ) : null}
            </div>
          </div>
          <RichEditor docKey={docKey} value={restored ?? doc?.content ?? ""} readOnly={readOnly} mono={section.mono ?? false} onChange={(html) => { setDraft(html); setDirty(true); }} />
          <p className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{words} words</span>
            <span>{doc ? `Last saved ${timeAgo(doc.updated_at)}` : "Not saved yet"}</span>
          </p>
        </section>
      </div>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Version history</SheetTitle>
            <SheetDescription>{section.label}. Every saved draft is kept.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 px-4 pb-6">
            {versions.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{doc ? "No earlier versions were stored for this section." : "Save a draft to start the history."}</p>
            ) : versions.map((v) => {
              const content = String((v.snapshot as { content?: string } | null)?.content ?? "");
              return (
                <div key={v.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">Version {v.version}</p>
                    <span className="text-xs text-muted-foreground">{dateTime(v.created_at)}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-xs text-muted-foreground">{toPlainText(content) || "(empty)"}</p>
                  {!readOnly ? (
                    <Button variant="outline" size="xs" className="mt-2.5" onClick={() => { setRestored(content); setLoadKey((k) => k + 1); setHistoryOpen(false); toast.info(`Version ${v.version} loaded into the editor. Save to keep it.`); }}>
                      <RotateCcw />Restore
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Regenerate is a demo control</DialogTitle>
            <DialogDescription>
              No language model is connected to the studio yet, so nothing is generated and your text stays exactly as it is. Once an AI provider is connected, this button will propose a new draft of "{section.label}" that you can accept or discard.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter><Button onClick={() => setRegenOpen(false)}>Understood</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
