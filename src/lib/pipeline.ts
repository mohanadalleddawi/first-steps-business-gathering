type StageLike = { stage_key: string; status: string; progress: number; position: number };

/** Project progress is the average of its stages; the current stage is the first one not yet approved. */
export function summarize(stages: StageLike[]) {
  const ordered = [...stages].sort((a, b) => a.position - b.position);
  const progress = ordered.length ? Math.round(ordered.reduce((s, x) => s + x.progress, 0) / ordered.length) : 0;
  const current = ordered.find((x) => x.status !== "approved")?.stage_key ?? "export";
  const approved = ordered.filter((x) => x.status === "approved").length;
  const status =
    ordered.length > 0 && approved === ordered.length ? "completed"
    : approved >= 8 ? "post_production"
    : approved >= 4 ? "in_production"
    : approved >= 1 || progress > 0 ? "pre_production"
    : "draft";
  return { progress, current_stage: current, status };
}

/** What a provider card may claim: nothing is ever "connected" until a real integration verifies the key. */
export function providerStatus(hasKey: boolean): { label: string; tone: "muted" | "warning" } {
  return hasKey ? { label: "Requires API Integration", tone: "warning" } : { label: "Not Configured", tone: "muted" };
}
