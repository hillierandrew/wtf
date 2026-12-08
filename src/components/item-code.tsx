import { itemCodeFor } from "@/lib/codes";

/** "Item code: X" line for a product name. Renders nothing when no Canada Computers item code is known. */
export function ItemCode({ name, className = "mt-1 block text-sm text-muted" }: { name: string; className?: string }) {
  const code = itemCodeFor(name);
  return code ? <span className={className}>Item code: {code}</span> : null;
}
