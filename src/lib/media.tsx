import { useQuery } from "@tanstack/react-query";
import { Film } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const BUCKET = "media";
/** Demo files are served by absolute or root-relative URL; uploads are private storage paths. */
export const isDirectUrl = (p: string) => p.startsWith("/") || p.startsWith("http");

export function useMediaUrl(path: string | null | undefined) {
  const direct = path && isDirectUrl(path) ? path : null;
  const q = useQuery({
    queryKey: ["signed-url", path],
    enabled: !!path && !direct,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path as string, 3600);
      if (error) throw new Error(error.message);
      return data.signedUrl;
    },
  });
  return direct ?? q.data ?? null;
}

export async function uploadFile(file: File, userId: string, folder: string) {
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-80);
  const path = `${userId}/${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeFile(path: string) {
  if (isDirectUrl(path)) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

export function StudioImage({
  src, alt, className, priority = false,
}: { src: string | null | undefined; alt: string; className?: string | undefined; priority?: boolean }) {
  const url = useMediaUrl(src);
  if (!url) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground/50", className)} role="img" aria-label={alt}>
        <Film className="size-6" />
      </div>
    );
  }
  return <img src={url} alt={alt} loading={priority ? "eager" : "lazy"} className={cn("object-cover", className)} />;
}
