import { createFileRoute } from "@tanstack/react-router";
import { DocumentStudio, type Section } from "@/components/studio/document-studio";

export const Route = createFileRoute("/_authenticated/story")({
  head: () => ({ meta: [{ title: "Story Studio | S001 – AI Film Factory" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <DocumentStudio kind="story" title="Story Studio" description="Develop the story from a single idea to a full screenplay." sections={SECTIONS} exportLabel="Export script" approveAllLabel="Approve story" />
  ),
});

const SECTIONS: Section[] = [
  { key: "idea", label: "Story Idea", hint: "The premise in one or two sentences." },
  { key: "summary", label: "Story Summary", hint: "A short synopsis anyone on the team can read in a minute." },
  { key: "plot", label: "Plot", hint: "Acts, turning points and the ending." },
  { key: "characters", label: "Characters", hint: "Who they are and what they want." },
  { key: "screenplay", label: "Screenplay", hint: "Scene headings, action and dialogue.", mono: true },
  { key: "dialogue", label: "Dialogue", hint: "Key lines and exchanges worth protecting." },
  { key: "outline", label: "Scene Outline", hint: "The ordered list of scenes." },
];
