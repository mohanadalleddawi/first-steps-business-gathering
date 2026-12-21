import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { projectOptions } from "@/components/studio/entity-forms";
import { FormDialog, type Field } from "@/components/studio/form-dialog";
import { useStudio } from "@/components/studio/studio-context";
import { DemoBadge, Notice, PageHeader, Panel, ProgressBar } from "@/components/studio/ui";
import { supabase } from "@/integrations/supabase/client";
import { COST_CATEGORIES } from "@/lib/constants";
import { useRemove, useRows, useSave } from "@/lib/data";
import { money, shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics & Costs | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: AnalyticsPage,
});

const KEYS = ["images", "video", "voice", "rendering", "storage"] as const;
const KEY_OF: Record<string, (typeof KEYS)[number]> = { "Image Generation": "images", "Video Generation": "video", "Voice Generation": "voice", Rendering: "rendering", Storage: "storage" };
const chartConfig = {
  images: { label: "Image generation", color: "var(--chart-2)" },
  video: { label: "Video generation", color: "var(--chart-1)" },
  voice: { label: "Voice generation", color: "var(--chart-3)" },
  rendering: { label: "Rendering", color: "var(--chart-4)" },
  storage: { label: "Storage", color: "var(--chart-5)" },
} satisfies ChartConfig;
const activityConfig = { events: { label: "Events", color: "var(--chart-1)" } } satisfies ChartConfig;

function AnalyticsPage() {
  const { showDemo } = useStudio();
  const qc = useQueryClient();
  const projects = useRows("projects");
  const entries = useRows("cost_entries", { order: "incurred_on", limit: 12 });
  const activity = useRows("activity_log", { limit: 500 });
  const save = useSave("cost_entries");
  const remove = useRemove("cost_entries");
  const [open, setOpen] = useState(false);

  // Totals come from database summaries, so they cover every entry, not just the rows listed below.
  const { data: monthly } = useSuspenseQuery({
    queryKey: ["cost_entries", "monthly", showDemo],
    queryFn: async () => {
      let q = supabase.from("cost_monthly").select("month, category, total, is_demo").order("month");
      if (!showDemo) q = q.eq("is_demo", false);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  const { data: byProject } = useSuspenseQuery({
    queryKey: ["cost_entries", "by_project", showDemo],
    queryFn: async () => {
      let q = supabase.from("cost_by_project").select("project_id, total, is_demo");
      if (!showDemo) q = q.eq("is_demo", false);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

  const byCategory = Object.fromEntries(COST_CATEGORIES.map((c) => [c, monthly.filter((m) => m.category === c).reduce((s, m) => s + Number(m.total ?? 0), 0)]));
  const total = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const months = [...new Set(monthly.map((m) => m.month).filter((m): m is string => !!m))].sort();
  const chart = months.map((m) => {
    const row: Record<string, number | string> = { month: format(new Date(m), "MMM yy") };
    for (const k of KEYS) row[k] = 0;
    for (const r of monthly.filter((x) => x.month === m)) {
      const k = KEY_OF[r.category ?? ""];
      if (k) row[k] = Number(row[k] ?? 0) + Number(r.total ?? 0);
    }
    return row;
  });
  const projectTotals = Object.entries(
    byProject.reduce<Record<string, number>>((acc, r) => { const k = r.project_id ?? "none"; acc[k] = (acc[k] ?? 0) + Number(r.total ?? 0); return acc; }, {}),
  ).map(([id, sum]) => ({ id, name: projects.find((p) => p.id === id)?.name ?? "No project", sum, demo: projects.find((p) => p.id === id)?.is_demo ?? false })).sort((a, b) => b.sum - a.sum);
  const maxProject = projectTotals[0]?.sum ?? 0;

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (7 - i) * 7 + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { week: format(start, "d MMM"), events: activity.filter((a) => { const t = new Date(a.created_at); return t >= start && t < end; }).length };
  });
  const hasDemo = showDemo && (monthly.some((m) => m.is_demo) || activity.some((a) => a.is_demo));

  const fields: Field[] = [
    { name: "category", label: "Category", type: "select", options: COST_CATEGORIES, half: true },
    { name: "amount", label: "Amount (USD)", type: "number", required: true, min: 0.01, max: 10000000, half: true },
    { name: "incurred_on", label: "Date", type: "date", required: true, half: true },
    { name: "provider", label: "Provider", maxLength: 80, half: true },
    { name: "project_id", label: "Project", type: "select", nullable: true, options: projectOptions(projects) },
    { name: "note", label: "Note", maxLength: 200 },
  ];

  const cards = [["Total AI costs", total], ["Image generation", byCategory["Image Generation"] ?? 0], ["Video generation", byCategory["Video Generation"] ?? 0], ["Voice generation", byCategory["Voice Generation"] ?? 0], ["Rendering", byCategory["Rendering"] ?? 0], ["Storage", byCategory["Storage"] ?? 0]] as const;

  return (
    <>
      <PageHeader title="Analytics & Costs" description="What productions cost and how busy the studio is." actions={<Button onClick={() => setOpen(true)}><Plus />Add cost entry</Button>} />
      {hasDemo ? (
        <Notice tone="warning" className="mb-6" title="These charts include demo data.">
          Demo amounts are invented examples. They are not real provider prices and not your spending. Add your own cost entries, or hide demo content in Settings → General, to see only real figures. Costs are entered by hand until providers report usage automatically.
        </Notice>
      ) : (
        <Notice className="mb-6" title="Costs are entered by hand for now.">Automatic usage and billing figures arrive when AI providers are connected.</Notice>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value], i) => (
          <div key={label} className="panel p-4">
            <p className="eyebrow">{label}</p>
            <p className={`mt-3 font-display font-semibold tabular-nums ${i === 0 ? "text-2xl text-primary" : "text-xl text-foreground"}`}>{money(value)}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Monthly spending" description="By category">
          {chart.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">No cost entries yet.</p> : (
            <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
              <BarChart data={chart} margin={{ left: 4, right: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {KEYS.map((k, i) => <Bar key={k} dataKey={k} stackId="a" fill={`var(--color-${k})`} radius={i === KEYS.length - 1 ? [3, 3, 0, 0] : 0} />)}
              </BarChart>
            </ChartContainer>
          )}
        </Panel>
        <Panel title="Project cost breakdown">
          {projectTotals.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">No costs recorded against a project.</p> : (
            <ul className="space-y-4">
              {projectTotals.map((p) => (
                <li key={p.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><span className="truncate font-medium">{p.name}</span>{p.demo ? <DemoBadge /> : null}</span>
                    <span className="tabular-nums text-muted-foreground">{money(p.sum)}</span>
                  </div>
                  <ProgressBar value={maxProject ? (p.sum / maxProject) * 100 : 0} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Production activity" description="Recorded events per week, last 8 weeks">
          <ChartContainer config={activityConfig} className="aspect-auto h-60 w-full">
            <BarChart data={weeks} margin={{ left: 4, right: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="events" fill="var(--color-events)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Panel>
        <Panel title="Latest cost entries" bodyClassName="p-0">
          {entries.length === 0 ? <p className="px-5 py-12 text-center text-sm text-muted-foreground">No entries yet. Add one to start tracking spend.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Category</TableHead><TableHead className="hidden sm:table-cell">Provider</TableHead><TableHead className="text-end">Amount</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{shortDate(e.incurred_on)}</TableCell>
                    <TableCell><span className="flex items-center gap-2">{e.category}{e.is_demo ? <DemoBadge /> : null}</span></TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{e.provider || "—"}</TableCell>
                    <TableCell className="text-end tabular-nums">{money(e.amount)}</TableCell>
                    <TableCell>{!e.is_demo ? <Button variant="ghost" size="icon-sm" aria-label="Delete cost entry" onClick={() => remove.mutate({ id: e.id, success: "Cost entry deleted" })}><Trash2 /></Button> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>

      <FormDialog open={open} onOpenChange={setOpen} title="Add cost entry" description="Record what you actually paid. Fields marked with * are required." fields={fields} initial={{ category: "Video Generation", incurred_on: new Date().toISOString().slice(0, 10) }} submitLabel="Add entry"
        onSubmit={async (values) => { await save.mutateAsync({ values, opts: { success: "Cost entry added" } }); void qc.invalidateQueries({ queryKey: ["cost_entries"] }); }} />
    </>
  );
}
