import { Fragment, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, ChevronRight, Clapperboard, Film, LogOut, MapPin, Plus, Search, Settings, Smartphone, Tv, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NAV } from "@/lib/constants";
import { listQuery } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { hasKey } from "@/lib/i18n";
import { useStudio } from "./studio-context";

function usePageLabel() {
  const { t } = useStudio();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const item = NAV.find((n) => path === n.to || path.startsWith(`${n.to}/`));
  const key = item ? `nav.${item.key}` : "";
  return { item, label: hasKey(key) ? t(key) : "Studio", detail: item && path !== item.to };
}

function GlobalSearch() {
  const { t, showDemo, setProjectId } = useStudio();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const projects = useQuery({ ...listQuery("projects", showDemo), enabled: open });
  const characters = useQuery({ ...listQuery("characters", showDemo), enabled: open });
  const scenes = useQuery({ ...listQuery("scenes", showDemo), enabled: open });
  const locations = useQuery({ ...listQuery("locations", showDemo), enabled: open });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <>
      <Button variant="outline" className="hidden h-9 w-64 justify-start gap-2 text-muted-foreground lg:flex xl:w-80" onClick={() => setOpen(true)}>
        <Search />
        <span className="flex-1 truncate text-start font-normal">{t("top.search")}</span>
        <kbd className="rounded border bg-muted px-1.5 font-mono text-[10px]">⌘K</kbd>
      </Button>
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Search" onClick={() => setOpen(true)}>
        <Search />
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t("top.search")} />
        <CommandList>
          <CommandEmpty>{projects.isLoading ? "Searching…" : "No results found."}</CommandEmpty>
          <CommandGroup heading="Pages">
            {NAV.map((n) => {
              const key = `nav.${n.key}`;
              return (
                <CommandItem key={n.key} value={`page ${n.key} ${hasKey(key) ? t(key) : ""}`} onSelect={() => go(() => void navigate({ to: n.to }))}>
                  <n.icon />
                  {hasKey(key) ? t(key) : n.key}
                </CommandItem>
              );
            })}
          </CommandGroup>
          {(projects.data?.length ?? 0) > 0 ? (
            <CommandGroup heading="Projects">
              {projects.data?.map((p) => (
                <CommandItem key={p.id} value={`project ${p.name} ${p.id}`} onSelect={() => go(() => { setProjectId(p.id); void navigate({ to: "/production" }); })}>
                  <Clapperboard />
                  {p.name}
                  <span className="ms-auto text-xs text-muted-foreground">{p.project_type}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {(characters.data?.length ?? 0) > 0 ? (
            <CommandGroup heading="Characters">
              {characters.data?.map((c) => (
                <CommandItem key={c.id} value={`character ${c.name} ${c.code} ${c.id}`} onSelect={() => go(() => void navigate({ to: "/characters/$characterId", params: { characterId: c.id } }))}>
                  <Users />
                  {c.name}
                  <span className="ms-auto slate-id">{c.code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {(scenes.data?.length ?? 0) > 0 ? (
            <CommandGroup heading="Scenes">
              {scenes.data?.map((s) => (
                <CommandItem key={s.id} value={`scene ${s.title} ${s.code} ${s.id}`} onSelect={() => go(() => { setProjectId(s.project_id); void navigate({ to: "/scenes" }); })}>
                  <Film />
                  {s.title}
                  <span className="ms-auto slate-id">{s.code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {(locations.data?.length ?? 0) > 0 ? (
            <CommandGroup heading="Locations">
              {locations.data?.map((l) => (
                <CommandItem key={l.id} value={`location ${l.name} ${l.code} ${l.id}`} onSelect={() => go(() => void navigate({ to: "/locations" }))}>
                  <MapPin />
                  {l.name}
                  <span className="ms-auto slate-id">{l.code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { t, showDemo, settings, updateSettings } = useStudio();
  const enabled = settings.notifyInApp !== false;
  const { data = [] } = useQuery({ ...listQuery("activity_log", showDemo, { limit: 12 }), enabled });
  const seen = settings.lastSeenActivity ?? "";
  const unread = data.filter((a) => !a.is_demo && a.created_at > seen).length;
  return (
    <Popover onOpenChange={(o) => { if (o && unread > 0) void updateSettings({ lastSeenActivity: new Date().toISOString() }); }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t("top.notifications")}>
          <Bell />
          {unread > 0 ? <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-background" /> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 text-sm font-semibold">{t("top.notifications")}</div>
        {!enabled ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">In-app notifications are turned off in Settings.</p>
        ) : data.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("top.noNotifications")}</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {data.map((a) => (
              <li key={a.id} className="px-4 py-2.5">
                <p className="text-sm text-foreground">{a.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {timeAgo(a.created_at)}
                  {a.is_demo ? " · demo" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

const CREATE = [
  { key: "create.project", to: "/projects", icon: Clapperboard },
  { key: "create.series", to: "/series", icon: Tv },
  { key: "create.character", to: "/characters", icon: Users },
  { key: "create.location", to: "/locations", icon: MapPin },
  { key: "create.scene", to: "/scenes", icon: Film },
  { key: "create.short", to: "/shorts", icon: Smartphone },
] as const;

export function TopBar() {
  const { t, profile, email, signOut } = useStudio();
  const { item, label, detail } = usePageLabel();
  const navigate = useNavigate();
  const initials = (profile.display_name || email).slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:px-5">
      <SidebarTrigger className="shrink-0" />
      <div className="min-w-0 flex-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/overview" className="hover:text-foreground">{t("common.home")}</Link>
          {item ? (
            <Fragment>
              <ChevronRight className="size-3 rtl:rotate-180" />
              {detail ? <Link to={item.to} className="hover:text-foreground">{label}</Link> : <span className="text-foreground">{label}</span>}
            </Fragment>
          ) : null}
          {detail ? (
            <Fragment>
              <ChevronRight className="size-3 rtl:rotate-180" />
              <span className="text-foreground">Details</span>
            </Fragment>
          ) : null}
        </nav>
        <p className="truncate font-display text-sm font-semibold text-foreground">{label}</p>
      </div>
      <GlobalSearch />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="h-9">
            <Plus />
            <span className="hidden sm:inline">{t("top.quickCreate")}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {CREATE.map((c) => (
            <DropdownMenuItem key={c.key} onSelect={() => void navigate({ to: c.to, search: { new: true } })}>
              <c.icon />
              {t(c.key)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Notifications />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="User menu">
            <Avatar className="size-8 border">
              <AvatarFallback className="bg-secondary text-xs font-semibold">{initials}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-medium">{profile.display_name || "Studio member"}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void navigate({ to: "/settings" })}>
            <Settings />
            {t("top.account")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void signOut()}>
            <LogOut />
            {t("top.signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
