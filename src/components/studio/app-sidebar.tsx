import { Link, useRouterState } from "@tanstack/react-router";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import { NAV } from "@/lib/constants";
import { hasKey, type TKey } from "@/lib/i18n";
import { Logo } from "./logo";
import { useStudio } from "./studio-context";

const GROUPS: { label: TKey; keys: string[] }[] = [
  { label: "group.studio", keys: ["overview", "projects", "series"] },
  { label: "group.development", keys: ["story", "bible", "characters", "locations"] },
  { label: "group.production", keys: ["production", "scenes", "generation", "media"] },
  { label: "group.post", keys: ["editor", "shorts", "publishing", "analytics"] },
  { label: "group.system", keys: ["settings"] },
];

export function AppSidebar() {
  const { t, rtl, settings } = useStudio();
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon" side={rtl ? "right" : "left"}>
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/overview" className="flex h-10 items-center gap-2.5 px-1.5" onClick={() => setOpenMobile(false)}>
          <Logo className="size-7 shrink-0" />
          {!collapsed ? (
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-sm font-semibold text-sidebar-accent-foreground">S001</span>
              <span className="block truncate text-[11px] text-sidebar-foreground/70">{settings.studioName?.trim() || "AI Film Factory"}</span>
            </span>
          ) : null}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {GROUPS.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel className="font-mono text-[10px] tracking-[0.14em] uppercase">{t(g.label)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((n) => g.keys.includes(n.key)).map((item) => {
                  const key = `nav.${item.key}`;
                  const label = hasKey(key) ? t(key) : item.key;
                  const active = path === item.to || path.startsWith(`${item.to}/`);
                  return (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton asChild isActive={active} tooltip={label} className="data-[active=true]:bg-sidebar-accent data-[active=true]:text-primary">
                        <Link to={item.to} onClick={() => setOpenMobile(false)}>
                          <item.icon />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {!collapsed ? (
        <SidebarFooter className="border-t border-sidebar-border">
          <p className="px-2 py-1 font-mono text-[10px] leading-relaxed tracking-wide text-sidebar-foreground/60">
            CONTROL CENTER · V1
            <br />
            AI engines not connected yet
          </p>
        </SidebarFooter>
      ) : null}
      <SidebarRail />
    </Sidebar>
  );
}
