import { formatDistanceToNow, format } from "date-fns";

export const timeAgo = (iso: string | null | undefined) =>
  iso ? formatDistanceToNow(new Date(iso), { addSuffix: true }) : "—";
export const shortDate = (iso: string | null | undefined) => (iso ? format(new Date(iso), "d MMM yyyy") : "—");
export const dateTime = (iso: string | null | undefined) => (iso ? format(new Date(iso), "d MMM yyyy, HH:mm") : "—");
export const money = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(n ?? 0));
export const duration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
};
export const fileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
};
/** Next sequential code such as SC-004 from existing codes. */
export const nextCode = (prefix: string, existing: string[]) => {
  const max = existing.reduce((m, c) => {
    const n = Number(c.replace(/^.*?(\d+)\D*$/, "$1"));
    return Number.isFinite(n) && c.startsWith(prefix) ? Math.max(m, n) : m;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
};
