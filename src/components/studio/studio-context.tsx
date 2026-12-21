import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { translate, type Lang, type TKey } from "@/lib/i18n";

export type StudioSettings = {
  language?: Lang;
  accent?: "amber" | "teal" | "crimson";
  density?: "comfortable" | "compact";
  showDemo?: boolean;
  projectId?: string | null;
  studioName?: string;
  defaultAspect?: string;
  defaultLanguage?: string;
  notifyInApp?: boolean;
  notifyJobs?: boolean;
  notifyApprovals?: boolean;
  telegramChatId?: string;
  telegramEnabled?: boolean;
  lastSeenActivity?: string;
};

type Profile = { id: string; display_name: string; avatar_url: string | null; settings: StudioSettings };

type Ctx = {
  userId: string;
  email: string;
  profile: Profile;
  settings: StudioSettings;
  showDemo: boolean;
  lang: Lang;
  rtl: boolean;
  t: (key: TKey) => string;
  projectId: string | null;
  setProjectId: (id: string | null) => void;
  updateSettings: (patch: StudioSettings, message?: string) => Promise<void>;
  updateProfile: (patch: { display_name?: string; avatar_url?: string | null }) => Promise<void>;
  signOut: () => Promise<void>;
};

const StudioContext = createContext<Ctx | null>(null);

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside the studio layout");
  return ctx;
}

export function StudioProvider({ userId, email, children }: { userId: string; email: string; children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: profile } = useSuspenseQuery({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase.from("profiles").select("id, display_name, avatar_url, settings").eq("id", userId).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) return { ...data, settings: (data.settings ?? {}) as StudioSettings };
      // Accounts created before the sign-up trigger existed get their profile on first visit.
      const fallback = email.split("@")[0] ?? "";
      const { error: insErr } = await supabase.from("profiles").insert({ id: userId, display_name: fallback });
      if (insErr) throw new Error(insErr.message);
      return { id: userId, display_name: fallback, avatar_url: null, settings: {} };
    },
  });

  const settings = profile.settings;
  const lang: Lang = settings.language === "ar" ? "ar" : "en";
  const rtl = lang === "ar";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = rtl ? "rtl" : "ltr";
    root.dataset["accent"] = settings.accent ?? "amber";
    root.dataset["density"] = settings.density ?? "comfortable";
    return () => {
      root.lang = "en";
      root.dir = "ltr";
    };
  }, [lang, rtl, settings.accent, settings.density]);

  const updateSettings = useCallback(
    async (patch: StudioSettings, message?: string) => {
      const next = { ...settings, ...patch };
      qc.setQueryData(["profile", userId], { ...profile, settings: next });
      const { error } = await supabase.from("profiles").update({ settings: next }).eq("id", userId);
      if (error) {
        qc.setQueryData(["profile", userId], profile);
        toast.error("Could not save settings", { description: error.message });
        return;
      }
      if (message) toast.success(message);
    },
    [profile, qc, settings, userId],
  );

  const updateProfile = useCallback(
    async (patch: { display_name?: string; avatar_url?: string | null }) => {
      const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
      if (error) {
        toast.error("Could not save profile", { description: error.message });
        return;
      }
      qc.setQueryData(["profile", userId], { ...profile, ...patch });
      toast.success("Profile saved");
    },
    [profile, qc, userId],
  );

  const signOut = useCallback(async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }, [navigate, qc]);

  const value = useMemo<Ctx>(
    () => ({
      userId, email, profile, settings, lang, rtl,
      showDemo: settings.showDemo !== false,
      t: (key) => translate(lang, key),
      projectId: settings.projectId ?? null,
      setProjectId: (id) => void updateSettings({ projectId: id }),
      updateSettings, updateProfile, signOut,
    }),
    [userId, email, profile, settings, lang, rtl, updateSettings, updateProfile, signOut],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}
