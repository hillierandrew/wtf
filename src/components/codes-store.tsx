import { ShowCodes } from "@/components/item-code";
import { PcBuilder } from "@/components/pc-builder";

/** Door 2222. A PC builder over the site's own parts, plus the full price list. The one place item codes print. */
export function CodesStore({ onLock }: { onLock: () => void }) {
  return (
    <ShowCodes.Provider value={true}>
      <PcBuilder onLock={onLock} />
    </ShowCodes.Provider>
  );
}
