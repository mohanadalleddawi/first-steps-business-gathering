import { useDeferredValue, useMemo } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useStudio } from "@/components/studio/studio-context";

type Tables = Database["public"]["Tables"];
export type TableName = Exclude<keyof Tables, "provider_secrets" | "profiles">;
export type Row<T extends keyof Tables> = Tables[T]["Row"];
export type Project = Row<"projects">;

// The generic helpers address tables by name, so they use the untyped client and return typed rows.
const db = supabase as unknown as SupabaseClient;

export type ListOpts = {
  eq?: Record<string, string | boolean | null | undefined>;
  order?: string;
  asc?: boolean;
  limit?: number;
};

export function listQuery<T extends TableName>(table: T, showDemo: boolean, o: ListOpts = {}) {
  return queryOptions({
    queryKey: [table, "list", showDemo, o] as const,
    queryFn: async (): Promise<Row<T>[]> => {
      let q = db.from(table).select("*");
      if (!showDemo) q = q.eq("is_demo", false);
      for (const [k, v] of Object.entries(o.eq ?? {})) {
        if (v === undefined) continue;
        q = v === null ? q.is(k, null) : q.eq(k, v);
      }
      q = q.order(o.order ?? "created_at", { ascending: o.asc ?? false }).order("id");
      const { data, error } = await q.limit(o.limit ?? 500);
      if (error) throw new Error(error.message);
      return (data ?? []) as Row<T>[];
    },
  });
}

/** Rows the signed-in person may see: their own plus, when enabled, the read-only demo rows. */
export function useRows<T extends TableName>(table: T, o: ListOpts = {}) {
  const { showDemo } = useStudio();
  // Deferring the filters keeps the current rows on screen while a new filter loads, instead of a skeleton flash.
  const key = useDeferredValue(JSON.stringify(o));
  const opts = useMemo(() => JSON.parse(key) as ListOpts, [key]);
  return useSuspenseQuery(listQuery(table, showDemo, opts)).data;
}

export function useCount(table: TableName, eq: Record<string, string | boolean> = {}) {
  const { showDemo } = useStudio();
  return useSuspenseQuery({
    queryKey: [table, "count", showDemo, eq],
    queryFn: async () => {
      let q = db.from(table).select("id", { count: "exact", head: true });
      if (!showDemo) q = q.eq("is_demo", false);
      for (const [k, v] of Object.entries(eq)) q = q.eq(k, v);
      const { count, error } = await q;
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  }).data;
}

export async function logActivity(type: string, message: string, projectId?: string | null) {
  await db.from("activity_log").insert({ type, message, project_id: projectId ?? null });
}

type SaveInput = { id?: string } & Record<string, unknown>;
type SaveOpts = { success?: string; activity?: { type: string; message: string; projectId?: string | null }; silent?: boolean };

export function useSave<T extends TableName>(table: T, extraInvalidate: TableName[] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ values, opts }: { values: SaveInput; opts?: SaveOpts }): Promise<Row<T>> => {
      const { id, ...rest } = values;
      const q = id ? db.from(table).update(rest).eq("id", id) : db.from(table).insert(rest);
      const { data, error } = await q.select().single();
      if (error) throw new Error(error.message);
      if (opts?.activity) await logActivity(opts.activity.type, opts.activity.message, opts.activity.projectId);
      return data as Row<T>;
    },
    onSuccess: (_d, { opts }) => {
      for (const t of [table, "activity_log", ...extraInvalidate]) void qc.invalidateQueries({ queryKey: [t] });
      if (!opts?.silent) toast.success(opts?.success ?? "Saved");
    },
    onError: (e: Error) => toast.error("Could not save", { description: e.message }),
  });
}

export function useRemove(table: TableName, extraInvalidate: TableName[] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; success?: string }) => {
      const { error } = await db.from(table).delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_d, v) => {
      for (const t of [table, "activity_log", ...extraInvalidate]) void qc.invalidateQueries({ queryKey: [t] });
      toast.success(v.success ?? "Deleted");
    },
    onError: (e: Error) => toast.error("Could not delete", { description: e.message }),
  });
}

/** Persists a new order by writing each row's position. */
export async function savePositions(table: TableName, ids: string[]) {
  const results = await Promise.all(ids.map((id, i) => db.from(table).update({ position: i + 1 }).eq("id", id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
}

export async function saveVersion(entityType: string, entityId: string, version: number, snapshot: unknown, note = "") {
  const { error } = await db.from("versions").insert({ entity_type: entityType, entity_id: entityId, version, snapshot, note });
  if (error) throw new Error(error.message);
}
