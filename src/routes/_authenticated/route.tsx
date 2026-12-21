import { Suspense } from "react";
import { CatchBoundary, Outlet, createFileRoute, redirect, useRouterState, type ErrorComponentProps } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/studio/app-sidebar";
import { StudioProvider } from "@/components/studio/studio-context";
import { TopBar } from "@/components/studio/top-bar";
import { PageSkeleton } from "@/components/studio/ui";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so the whole signed-in area renders client-side only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { userId: data.user.id, email: data.user.email ?? "" };
  },
  component: StudioLayout,
});

function PageError({ error, reset }: ErrorComponentProps) {
  const qc = useQueryClient();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" />
      </div>
      <h2 className="mt-4 text-base font-semibold">This page could not load</h2>
      <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error && error.message ? error.message : "Something went wrong while loading your data."}</p>
      <Button className="mt-5" variant="outline" onClick={() => { void qc.resetQueries(); reset(); }}>
        Try again
      </Button>
    </div>
  );
}

function StudioLayout() {
  const { userId, email } = Route.useRouteContext();
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <StudioProvider userId={userId} email={email}>
        <SidebarProvider>
          <div className="flex min-h-screen w-full">
            <AppSidebar />
            <SidebarInset className="min-w-0 bg-background">
              <TopBar />
              <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
                <CatchBoundary getResetKey={() => path} errorComponent={PageError}>
                  <Suspense fallback={<PageSkeleton />}>
                    <Outlet />
                  </Suspense>
                </CatchBoundary>
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </StudioProvider>
    </Suspense>
  );
}
