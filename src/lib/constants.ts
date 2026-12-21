import {
  LayoutDashboard, Clapperboard, Tv, PenLine, BookOpen, Users, MapPin, Workflow, Film, Sparkles,
  Images, Scissors, Smartphone, Send, BarChart3, Settings, type LucideIcon,
} from "lucide-react";

export type NavItem = { key: string; to: string; icon: LucideIcon };

export const NAV = [
  { key: "overview", to: "/overview", icon: LayoutDashboard },
  { key: "projects", to: "/projects", icon: Clapperboard },
  { key: "series", to: "/series", icon: Tv },
  { key: "story", to: "/story", icon: PenLine },
  { key: "bible", to: "/bible", icon: BookOpen },
  { key: "characters", to: "/characters", icon: Users },
  { key: "locations", to: "/locations", icon: MapPin },
  { key: "production", to: "/production", icon: Workflow },
  { key: "scenes", to: "/scenes", icon: Film },
  { key: "generation", to: "/generation", icon: Sparkles },
  { key: "media", to: "/media", icon: Images },
  { key: "editor", to: "/editor", icon: Scissors },
  { key: "shorts", to: "/shorts", icon: Smartphone },
  { key: "publishing", to: "/publishing", icon: Send },
  { key: "analytics", to: "/analytics", icon: BarChart3 },
  { key: "settings", to: "/settings", icon: Settings },
] as const satisfies readonly NavItem[];

export const STAGES = [
  { key: "story", label: "Story Development" },
  { key: "script", label: "Scriptwriting" },
  { key: "bible", label: "Production Bible" },
  { key: "characters", label: "Character Design" },
  { key: "breakdown", label: "Scene Breakdown" },
  { key: "images", label: "Image Generation" },
  { key: "video", label: "Video Generation" },
  { key: "audio", label: "Voice & Audio" },
  { key: "editing", label: "Editing" },
  { key: "export", label: "Final Export" },
] as const;

export const stageLabel = (key: string) => STAGES.find((s) => s.key === key)?.label ?? key;

export const PROJECT_TYPES = ["Short Film", "Feature Film", "TV Series", "Documentary", "Advertisement", "Social Media Content"];
export const LANGUAGES = ["English", "Arabic", "French", "Spanish", "German", "Turkish", "Other"];
export const ASPECT_RATIOS = ["16:9", "9:16", "1:1", "4:3", "2.39:1", "1.85:1"];
export const PROJECT_STATUSES = ["draft", "pre_production", "in_production", "post_production", "completed"];
export const DOC_STATUSES = ["draft", "in_review", "approved"];
export const STAGE_STATUSES = ["not_started", "in_progress", "in_review", "approved", "blocked"];
export const ITEM_STATUSES = ["draft", "in_progress", "in_review", "approved"];
export const EPISODE_STATUSES = ["planned", "scripting", "in_production", "completed"];
export const SERIES_STATUSES = ["development", "in_production", "completed"];
export const SHORT_STATUSES = ["draft", "ready", "published"];
export const POST_STATUSES = ["draft", "queued", "scheduled", "published"];
export const PLATFORMS = ["YouTube", "YouTube Shorts", "TikTok", "Instagram Reels", "Facebook"];
export const COST_CATEGORIES = ["Image Generation", "Video Generation", "Voice Generation", "Rendering", "Storage"];
export const MEDIA_CATEGORIES = ["Images", "Videos", "Audio", "Music", "Sound Effects", "Scripts", "Characters", "Locations"];
export const TIMES_OF_DAY = ["Dawn", "Morning", "Day", "Golden hour", "Dusk", "Night"];
export const SHOT_TYPES = ["Extreme wide", "Wide", "Medium", "Close-up", "Extreme close-up", "Over the shoulder", "Insert", "Tracking", "POV"];
export const CAMERA_ANGLES = ["Eye level", "Slightly low", "Low angle", "High angle", "Top down", "Dutch"];
export const CAMERA_MOVES = ["Static", "Slow push in", "Pull out", "Pan", "Tilt", "Handheld", "Steadicam follow", "Crane down", "Orbit"];
export const ENVIRONMENTS = ["Interior", "Exterior", "Interior / Exterior", "Virtual"];

export type ProviderDef = { key: string; name: string; category: string; docs: string };
export const PROVIDER_CATEGORIES = ["Language Models", "Image Generation", "Video Generation", "Voice Generation", "Music Generation"];
export const PROVIDERS: ProviderDef[] = [
  { key: "openai", name: "OpenAI", category: "Language Models", docs: "https://platform.openai.com/docs" },
  { key: "anthropic", name: "Anthropic Claude", category: "Language Models", docs: "https://docs.anthropic.com" },
  { key: "openai-images", name: "OpenAI Images", category: "Image Generation", docs: "https://platform.openai.com/docs/guides/images" },
  { key: "higgsfield", name: "Higgsfield", category: "Image Generation", docs: "https://higgsfield.ai" },
  { key: "kling", name: "Kling AI", category: "Video Generation", docs: "https://klingai.com" },
  { key: "runway", name: "Runway", category: "Video Generation", docs: "https://docs.dev.runwayml.com" },
  { key: "veo", name: "Google Veo", category: "Video Generation", docs: "https://ai.google.dev/gemini-api/docs/video" },
  { key: "elevenlabs", name: "ElevenLabs", category: "Voice Generation", docs: "https://elevenlabs.io/docs" },
  { key: "elevenlabs-music", name: "ElevenLabs Music", category: "Music Generation", docs: "https://elevenlabs.io/docs" },
];

export type Tone = "muted" | "info" | "warning" | "success" | "danger" | "primary";
export const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "muted" },
  planned: { label: "Planned", tone: "muted" },
  development: { label: "Development", tone: "muted" },
  not_started: { label: "Not started", tone: "muted" },
  queued: { label: "Queued", tone: "muted" },
  scripting: { label: "Scripting", tone: "info" },
  pre_production: { label: "Pre-production", tone: "info" },
  in_progress: { label: "In progress", tone: "info" },
  running: { label: "Running", tone: "info" },
  scheduled: { label: "Scheduled", tone: "info" },
  in_production: { label: "In production", tone: "primary" },
  post_production: { label: "Post-production", tone: "warning" },
  in_review: { label: "In review", tone: "warning" },
  ready: { label: "Ready", tone: "success" },
  approved: { label: "Approved", tone: "success" },
  completed: { label: "Completed", tone: "success" },
  published: { label: "Published", tone: "success" },
  blocked: { label: "Blocked", tone: "danger" },
  failed: { label: "Failed", tone: "danger" },
  archived: { label: "Archived", tone: "muted" },
  simulated: { label: "Demo run", tone: "primary" },
};
export const statusLabel = (s: string) => STATUS_META[s]?.label ?? s;
export const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: statusLabel(v) }));
