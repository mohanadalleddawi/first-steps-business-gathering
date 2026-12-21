import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Film, Send, Sparkles, Users, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/studio/logo";
import hero from "@/assets/demo/proj-neon.jpg.asset.json";
import still1 from "@/assets/demo/loc-alley.jpg.asset.json";
import still2 from "@/assets/demo/char-juno.jpg.asset.json";
import still3 from "@/assets/demo/loc-outpost.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "S001 – AI Film Factory | Production control center" },
      { name: "description", content: "Plan, write, break down and track AI-generated films and series. One studio for projects, scripts, characters, scenes, media and publishing." },
      { property: "og:title", content: "S001 – AI Film Factory" },
      { property: "og:description", content: "One studio for AI film and series production: story, characters, scenes, media and release." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: BookOpen, title: "Story to screenplay", text: "Idea, plot, dialogue and a Production Bible with saved versions and approvals." },
  { icon: Users, title: "Cast and locations", text: "Character profiles, reference galleries, palettes and continuity notes." },
  { icon: Film, title: "Scenes and shots", text: "A storyboard of every scene with camera, prompt and status per shot." },
  { icon: Workflow, title: "Ten-stage pipeline", text: "From story development to final export, with progress on every stage." },
  { icon: Sparkles, title: "Ready for AI engines", text: "Provider settings prepared for image, video, voice and music generation." },
  { icon: Send, title: "Shorts and publishing", text: "Vertical cuts, captions and a release queue for every platform." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <Logo className="size-7" />
            <span className="font-display text-sm font-semibold">S001 · AI Film Factory</span>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <img src={hero.url} alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/75 to-background/40" />
        <div className="mx-auto max-w-6xl px-5 pt-40 pb-24 sm:pt-52 sm:pb-32">
          <p className="eyebrow text-primary">Production control center</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight font-semibold sm:text-6xl">
            Run an entire film studio from one screen.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            S001 organises AI-generated films and series from the first idea to the final export: scripts, characters,
            locations, scenes, shots, media and release.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/overview">
                Open the studio
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/auth">Create an account</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-card p-6">
              <f.icon className="size-5 text-primary" />
              <h2 className="mt-4 text-base font-semibold">{f.title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <p className="eyebrow">From the sample production</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[{ a: still1, t: "Sector 9 Alley" }, { a: still2, t: "Juno, courier" }, { a: still3, t: "Kepler Outpost" }].map((s) => (
            <figure key={s.t} className="overflow-hidden rounded-lg border">
              <img src={s.a.url} alt={s.t} loading="lazy" className="aspect-video w-full object-cover" />
              <figcaption className="slate-id border-t bg-card px-3 py-2">{s.t}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-xs text-muted-foreground">
          <span>S001 – AI Film Factory</span>
          <span>Management interface. AI generation engines are connected in a later phase.</span>
        </div>
      </footer>
    </div>
  );
}
