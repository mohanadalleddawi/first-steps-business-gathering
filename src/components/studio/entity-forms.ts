import { ENVIRONMENTS, ITEM_STATUSES, opts } from "@/lib/constants";
import type { Project } from "@/lib/data";
import type { Field } from "./form-dialog";

export const projectOptions = (projects: Project[]) =>
  projects.filter((p) => !p.is_demo && !p.archived).map((p) => ({ value: p.id, label: p.name }));

export const characterFields = (projects: Project[]): Field[] => [
  { name: "project_id", label: "Project", type: "select", required: true, options: projectOptions(projects) },
  { name: "name", label: "Name", required: true, maxLength: 80, half: true },
  { name: "role", label: "Role", maxLength: 60, half: true, placeholder: "Protagonist" },
  { name: "age", label: "Age", type: "number", min: 0, max: 200, half: true },
  { name: "status", label: "Status", type: "select", options: opts(ITEM_STATUSES), half: true },
  { name: "description", label: "Description", type: "textarea", maxLength: 2000 },
  { name: "traits", label: "Personality", maxLength: 200, placeholder: "Guarded, exact, dry humor" },
  { name: "voice_profile", label: "Voice profile", maxLength: 200, placeholder: "Low alto, unhurried" },
  { name: "portrait", label: "Portrait", type: "image", folder: "characters" },
];

export const locationFields = (projects: Project[]): Field[] => [
  { name: "project_id", label: "Project", type: "select", required: true, options: projectOptions(projects) },
  { name: "name", label: "Name", required: true, maxLength: 80, half: true },
  { name: "environment", label: "Environment", type: "select", options: ENVIRONMENTS, half: true },
  { name: "description", label: "Description", type: "textarea", maxLength: 2000 },
  { name: "lighting", label: "Lighting", maxLength: 200, half: true, placeholder: "Warm lamp, blind shadows" },
  { name: "weather", label: "Weather", maxLength: 120, half: true, placeholder: "Heavy rain" },
  { name: "color_palette", label: "Color palette", type: "tags", placeholder: "#0E3B43, #E8A23A, #111418", help: "Up to six hex colors, separated by commas." },
  { name: "continuity_notes", label: "Continuity notes", type: "textarea", maxLength: 2000 },
  { name: "image", label: "Location image", type: "image", folder: "locations" },
];

/** Keeps only valid hex colors, at most six. */
export const cleanPalette = (v: unknown) =>
  (Array.isArray(v) ? v : []).map((c) => (String(c).startsWith("#") ? String(c) : `#${String(c)}`)).filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(c)).slice(0, 6);
