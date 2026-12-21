import { useEffect, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StudioImage, uploadFile } from "@/lib/media";
import { cn } from "@/lib/utils";
import { useStudio } from "./studio-context";

export type Option = { value: string; label: string };
export type Field = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "image" | "tags" | "multi" | "date" | "datetime";
  required?: boolean;
  options?: Option[] | string[];
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  /** Longest text accepted; defaults to 160 for single-line and 8000 for multi-line fields. */
  maxLength?: number;
  rows?: number;
  half?: boolean;
  /** Adds a "None" choice to a select and stores null for it. */
  nullable?: boolean;
  folder?: string;
};
export type Values = Record<string, unknown>;

const NONE = "__none__";
const normalize = (o: Option[] | string[] | undefined): Option[] =>
  (o ?? []).map((x) => (typeof x === "string" ? { value: x, label: x } : x));

export function validate(fields: Field[], values: Values) {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.name];
    const type = f.type ?? "text";
    const empty = v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
    if (f.required && empty) {
      errors[f.name] = `${f.label} is required`;
      continue;
    }
    if (empty) continue;
    if (type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n)) errors[f.name] = `${f.label} must be a number`;
      else if (f.min !== undefined && n < f.min) errors[f.name] = `${f.label} must be at least ${f.min}`;
      else if (f.max !== undefined && n > f.max) errors[f.name] = `${f.label} must be at most ${f.max}`;
    }
    if ((type === "text" || type === "textarea") && typeof v === "string") {
      const limit = f.maxLength ?? (type === "text" ? 160 : 8000);
      if (v.trim().length === 0 && f.required) errors[f.name] = `${f.label} is required`;
      else if (v.length > limit) errors[f.name] = `${f.label} must be ${limit} characters or fewer`;
    }
  }
  return errors;
}

/** Turns raw form values into what gets stored: trimmed text, real numbers, null for empty optional values. */
export function clean(fields: Field[], values: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = values[f.name];
    const type = f.type ?? "text";
    if (type === "number") out[f.name] = v === "" || v === null || v === undefined ? (f.required ? 0 : null) : Number(v);
    else if (type === "tags") out[f.name] = Array.isArray(v) ? v : String(v ?? "").split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean);
    else if (type === "multi") out[f.name] = Array.isArray(v) ? v : [];
    else if (type === "select") out[f.name] = v === NONE || v === "" || v === undefined ? (f.nullable ? null : v) : v;
    else if (type === "image") out[f.name] = v ? v : null;
    else if (type === "date") out[f.name] = v ? v : null;
    else if (type === "datetime") out[f.name] = v ? new Date(String(v)).toISOString() : null;
    else out[f.name] = typeof v === "string" ? v.trim() : (v ?? "");
  }
  return out;
}

const toLocalInput = (iso: unknown) => {
  if (!iso) return "";
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function ImageField({ value, onChange, folder = "images", label }: { value: string | null; onChange: (v: string | null) => void; folder?: string; label: string }) {
  const { userId } = useStudio();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Choose an image file");
    if (file.size > 10 * 1024 * 1024) return void toast.error("Images must be 10 MB or smaller");
    setBusy(true);
    try {
      onChange(await uploadFile(file, userId, folder));
    } catch (e) {
      toast.error("Upload failed", { description: e instanceof Error ? e.message : "Try again" });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  return (
    <div className="flex items-center gap-3">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
        <StudioImage src={value} alt={label} className="size-full" />
        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/*" className="hidden" aria-label={`${label} file`} onChange={(e) => void pick(e.target.files?.[0])} />
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus />
          {value ? "Replace" : "Upload"}
        </Button>
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            <X />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function FormDialog({ open, onOpenChange, title, description, fields, initial, onSubmit, submitLabel = "Save", wide = false }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string | undefined;
  fields: Field[];
  initial?: Values | null;
  onSubmit: (values: Values) => Promise<unknown>;
  submitLabel?: string;
  wide?: boolean;
}) {
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const next: Values = {};
    for (const f of fields) {
      const v = initial?.[f.name];
      if (f.type === "tags") next[f.name] = Array.isArray(v) ? v.join(", ") : (v ?? "");
      else if (f.type === "multi") next[f.name] = Array.isArray(v) ? v : [];
      else if (f.type === "datetime") next[f.name] = toLocalInput(v);
      else if (f.type === "select") next[f.name] = v ?? (f.nullable ? NONE : (normalize(f.options)[0]?.value ?? ""));
      else next[f.name] = v ?? (f.type === "image" ? null : "");
    }
    setValues(next);
    setErrors({});
    // Reset only when the dialog opens; field definitions are stable per dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name: string, v: unknown) => {
    setValues((p) => ({ ...p, [name]: v }));
    setErrors((p) => {
      if (!p[name]) return p;
      const { [name]: _removed, ...rest } = p;
      return rest;
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(fields, values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    try {
      await onSubmit(clean(fields, values));
      onOpenChange(false);
    } catch {
      // The mutation already reported the failure; keep the dialog open so nothing typed is lost.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (busy ? undefined : onOpenChange(o))}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", wide ? "sm:max-w-3xl" : "sm:max-w-xl")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? "Fields marked with * are required."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} noValidate className="grid grid-cols-2 gap-x-4 gap-y-4">
          {fields.map((f) => {
            const type = f.type ?? "text";
            const id = `f-${f.name}`;
            const err = errors[f.name];
            const v = values[f.name];
            return (
              <div key={f.name} className={cn("min-w-0 space-y-1.5", f.half ? "col-span-2 sm:col-span-1" : "col-span-2")}>
                <Label htmlFor={id}>
                  {f.label}
                  {f.required ? <span className="text-primary"> *</span> : null}
                </Label>
                {type === "textarea" ? (
                  <Textarea id={id} rows={f.rows ?? 3} value={String(v ?? "")} placeholder={f.placeholder} aria-invalid={!!err} onChange={(e) => set(f.name, e.target.value)} />
                ) : type === "select" ? (
                  <Select value={String(v ?? "")} onValueChange={(x) => set(f.name, x)}>
                    <SelectTrigger id={id} aria-invalid={!!err}><SelectValue placeholder="Choose" /></SelectTrigger>
                    <SelectContent>
                      {f.nullable ? <SelectItem value={NONE}>None</SelectItem> : null}
                      {normalize(f.options).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : type === "image" ? (
                  <ImageField value={(v as string | null) ?? null} onChange={(x) => set(f.name, x)} folder={f.folder ?? "images"} label={f.label} />
                ) : type === "multi" ? (
                  <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-md border p-3">
                    {normalize(f.options).length === 0 ? <p className="col-span-2 text-xs text-muted-foreground">Nothing to choose from yet.</p> : null}
                    {normalize(f.options).map((o) => {
                      const list = Array.isArray(v) ? (v as string[]) : [];
                      return (
                        <label key={o.value} className="flex items-center gap-2 text-sm">
                          <Checkbox checked={list.includes(o.value)} onCheckedChange={(c) => set(f.name, c ? [...list, o.value] : list.filter((x) => x !== o.value))} />
                          <span className="truncate">{o.label}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <Input
                    id={id}
                    type={type === "number" ? "number" : type === "date" ? "date" : type === "datetime" ? "datetime-local" : "text"}
                    value={String(v ?? "")}
                    placeholder={f.placeholder}
                    aria-invalid={!!err}
                    {...(f.min !== undefined ? { min: f.min } : {})}
                    {...(f.max !== undefined ? { max: f.max } : {})}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                )}
                {err ? <p className="text-xs text-destructive" role="alert">{err}</p> : f.help ? <p className="text-xs text-muted-foreground">{f.help}</p> : null}
              </div>
            );
          })}
          <DialogFooter className="col-span-2 mt-2">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
