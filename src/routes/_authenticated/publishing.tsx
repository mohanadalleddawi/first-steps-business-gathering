import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Hash, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { projectOptions } from "@/components/studio/entity-forms";
import { FormDialog, type Field, type Values } from "@/components/studio/form-dialog";
import { ConfirmDialog, DemoBadge, EmptyState, Notice, PageHeader, Pill, StatusBadge, useConfirm } from "@/components/studio/ui";
import { PLATFORMS, POST_STATUSES, opts } from "@/lib/constants";
import { useRemove, useRows, useSave, type Row } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { StudioImage } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/publishing")({
  head: () => ({ meta: [{ title: "Publishing | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: PublishingPage,
});

type Post = Row<"publish_posts">;
const TABS = [
  { key: "queue", label: "Publishing queue", statuses: ["draft", "queued"] },
  { key: "scheduled", label: "Scheduled posts", statuses: ["scheduled"] },
  { key: "published", label: "Published content", statuses: ["published"] },
];

function PublishingPage() {
  const posts = useRows("publish_posts");
  const projects = useRows("projects");
  const shorts = useRows("shorts");
  const save = useSave("publish_posts");
  const remove = useRemove("publish_posts");
  const [tab, setTab] = useState("queue");
  const [dialog, setDialog] = useState<{ open: boolean; row: Post | null }>({ open: false, row: null });
  const del = useConfirm<Post>();
  const active = TABS.find((t) => t.key === tab) ?? TABS[0];
  const rows = posts.filter((p) => active?.statuses.includes(p.status));

  const fields: Field[] = [
    { name: "platform", label: "Platform", type: "select", options: PLATFORMS, half: true },
    { name: "status", label: "Status", type: "select", options: opts(POST_STATUSES), half: true },
    { name: "title", label: "Title", required: true, maxLength: 100 },
    { name: "description", label: "Description", type: "textarea", maxLength: 5000 },
    { name: "hashtags", label: "Hashtags", type: "tags", placeholder: "aifilm, noir, shortfilm", help: "Separate with commas. The # is added for you." },
    { name: "scheduled_at", label: "Scheduled for", type: "datetime", half: true, help: "Needed when the status is Scheduled." },
    { name: "short_id", label: "Short", type: "select", nullable: true, half: true, options: shorts.filter((s) => !s.is_demo).map((s) => ({ value: s.id, label: s.title })) },
    { name: "project_id", label: "Project", type: "select", nullable: true, options: projectOptions(projects) },
    { name: "thumbnail", label: "Thumbnail", type: "image", folder: "posts" },
  ];

  const submit = async (values: Values) => {
    const status = String(values["status"]);
    if (status === "scheduled" && !values["scheduled_at"]) {
      toast.error("Choose a date and time for a scheduled post.");
      throw new Error("missing schedule");
    }
    const tags = (values["hashtags"] as string[]).map((t) => t.replace(/\s+/g, "")).filter(Boolean).slice(0, 30);
    await save.mutateAsync({
      values: {
        ...(dialog.row ? { id: dialog.row.id } : {}), ...values, hashtags: tags,
        published_at: status === "published" ? (dialog.row?.published_at ?? new Date().toISOString()) : null,
        scheduled_at: status === "scheduled" ? values["scheduled_at"] : null,
      },
      opts: { success: dialog.row ? "Post updated" : "Post created" },
    });
    setTab(status === "scheduled" ? "scheduled" : status === "published" ? "published" : "queue");
  };

  return (
    <>
      <PageHeader title="Publishing" description="Plan what goes out, where and when." actions={<Button onClick={() => setDialog({ open: true, row: null })}><Plus />New post</Button>} />
      <Notice tone="warning" className="mb-5" title="Nothing is posted automatically yet.">
        No platform account is connected, so the studio does not upload or schedule anything on your behalf. Use this page to plan releases; mark a post Published after you have posted it yourself.
      </Notice>

      <ul className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {PLATFORMS.map((p) => (
          <li key={p} className="panel p-3.5">
            <p className="truncate text-sm font-medium text-foreground">{p}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Pill>Not Configured</Pill>
              <span className="text-xs text-muted-foreground">{posts.filter((x) => x.platform === p).length} posts</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b pb-px" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={t.key === tab} onClick={() => setTab(t.key)} className={cn("shrink-0 border-b-2 px-3 py-2 text-sm transition-colors", t.key === tab ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t.label}<span className="ms-1.5 text-xs text-muted-foreground">{posts.filter((p) => t.statuses.includes(p.status)).length}</span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Send} title={`Nothing in ${active?.label.toLowerCase() ?? "this list"}`} description="Create a post to plan a release, or create one from a short in Shorts Studio." action={<Button variant="outline" onClick={() => setDialog({ open: true, row: null })}><Plus />New post</Button>} />
      ) : (
        <ul className="space-y-3">
          {rows.map((p) => (
            <li key={p.id} className="panel grid grid-cols-[auto_minmax(0,1fr)] gap-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <StudioImage src={p.thumbnail} alt={`${p.title} thumbnail`} className="h-20 w-32 rounded" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="info">{p.platform}</Pill>
                  <StatusBadge status={p.status} />
                  {p.is_demo ? <DemoBadge /> : null}
                </div>
                <h2 className="mt-1.5 truncate text-sm font-semibold text-foreground">{p.title}</h2>
                <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{p.description || "No description"}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {p.hashtags.length > 0 ? <span className="flex items-center gap-1"><Hash className="size-3" />{p.hashtags.join(" #")}</span> : null}
                  {p.status === "scheduled" ? <span className="flex items-center gap-1"><CalendarClock className="size-3" />{dateTime(p.scheduled_at)}</span> : null}
                  {p.status === "published" ? <span>Marked published {dateTime(p.published_at)}</span> : null}
                  <span>{projects.find((x) => x.id === p.project_id)?.name ?? "No project"}</span>
                </p>
              </div>
              {!p.is_demo ? (
                <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                  {p.status === "draft" ? <Button variant="outline" size="sm" onClick={() => save.mutate({ values: { id: p.id, status: "queued" }, opts: { success: "Added to the queue" } })}>Queue</Button> : null}
                  {p.status !== "published" ? <Button variant="outline" size="sm" onClick={() => save.mutate({ values: { id: p.id, status: "published", published_at: new Date().toISOString(), scheduled_at: null }, opts: { success: "Marked as published" } })}>Mark published</Button> : null}
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.title}`} onClick={() => setDialog({ open: true, row: p })}><Pencil /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.title}`} onClick={() => del.ask(p)}><Trash2 /></Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <FormDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} title={dialog.row ? "Post details" : "New post"} fields={fields} initial={dialog.row ?? { platform: "YouTube", status: "draft" }} onSubmit={submit} submitLabel={dialog.row ? "Save changes" : "Create post"} />
      <ConfirmDialog open={!!del.target} onOpenChange={(o) => !o && del.close()} title={`Delete "${del.target?.title ?? ""}"?`} description="This post is permanently deleted from your plan."
        onConfirm={() => { if (del.target) remove.mutate({ id: del.target.id, success: "Post deleted" }); del.close(); }} />
    </>
  );
}
