import { ASPECT_RATIOS, LANGUAGES, PROJECT_STATUSES, PROJECT_TYPES, opts } from "@/lib/constants";
import type { Field } from "./form-dialog";

export const projectFields = (editing: boolean): Field[] => [
  { name: "name", label: "Project name", required: true, maxLength: 120, placeholder: "The First Story" },
  { name: "description", label: "Description", type: "textarea", maxLength: 1000 },
  { name: "project_type", label: "Project type", type: "select", options: PROJECT_TYPES, half: true },
  { name: "genre", label: "Genre", half: true, maxLength: 60, placeholder: "Drama" },
  { name: "language", label: "Language", type: "select", options: LANGUAGES, half: true },
  { name: "aspect_ratio", label: "Aspect ratio", type: "select", options: ASPECT_RATIOS, half: true },
  { name: "target_duration_min", label: "Target duration (minutes)", type: "number", required: true, min: 1, max: 1000, half: true },
  { name: "budget", label: "Budget (USD)", type: "number", min: 0, max: 100000000, half: true },
  { name: "visual_style", label: "Visual style", maxLength: 200, placeholder: "Warm, handheld, natural light" },
  ...(editing
    ? ([
        { name: "status", label: "Production status", type: "select", options: opts(PROJECT_STATUSES), half: true },
        { name: "progress", label: "Progress (%)", type: "number", min: 0, max: 100, half: true },
      ] satisfies Field[])
    : []),
  { name: "cover_image", label: "Cover image", type: "image", folder: "covers" },
];
