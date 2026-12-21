import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

/** Shared search shape for pages that Quick Create can open with a "new" dialog. */
export const newSearch = (s: Record<string, unknown>): { new?: boolean } => (s["new"] ? { new: true } : {});

/** Opens the create dialog once when the page was reached through Quick Create, then clears the flag. */
export function useNewParam(isNew: boolean | undefined, open: () => void) {
  const navigate = useNavigate();
  useEffect(() => {
    if (!isNew) return;
    open();
    void navigate({ to: ".", search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew]);
}
