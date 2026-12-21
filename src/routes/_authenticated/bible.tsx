import { createFileRoute } from "@tanstack/react-router";
import { DocumentStudio, type Section } from "@/components/studio/document-studio";

export const Route = createFileRoute("/_authenticated/bible")({
  head: () => ({ meta: [{ title: "Production Bible | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <DocumentStudio kind="bible" title="Production Bible" description="The rules that keep every scene consistent: story, look, voices and continuity." sections={SECTIONS} exportLabel="Export bible" approveAllLabel="Approve bible" />
  ),
});

const SECTIONS: Section[] = [
  { key: "story", label: "Story Bible", hint: "Tone, themes and rules of the world." },
  { key: "character", label: "Character Bible", hint: "Behaviour and appearance rules for each character." },
  { key: "visual", label: "Visual Bible", hint: "Palette, lenses, framing and texture." },
  { key: "location", label: "Location Bible", hint: "What must stay true about each place." },
  { key: "voice", label: "Voice Bible", hint: "How each character sounds." },
  { key: "timeline", label: "Timeline", hint: "The order of events in story time." },
  { key: "continuity", label: "Continuity Rules", hint: "Details that must never change between shots." },
];
