import { createContext, useContext } from "react";
import { itemCodeFor } from "@/lib/codes";

/** Item codes print only where this is true. Store 2222 turns it on. Search matches codes everywhere either way. */
export const ShowCodes = createContext(false);
export function useShowCodes() {
  return useContext(ShowCodes);
}

/** "Item code: X" for a code we already have. Renders nothing outside store 2222, or when there is no code. */
export function CodeLabel({ code, className = "mt-1 block text-sm text-muted" }: { code: string | null | undefined; className?: string }) {
  const on = useShowCodes();
  return on && code ? <span className={className}>Item code: {code}</span> : null;
}

/** Same, looked up by product name for shelves built from the older parts list. */
export function ItemCode({ name, className }: { name: string; className?: string }) {
  return <CodeLabel code={itemCodeFor(name)} className={className} />;
}
