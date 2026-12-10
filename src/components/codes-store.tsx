import { Prices } from "@/components/prices";
import { ShowCodes } from "@/components/item-code";

/** Door 2222. The Prices catalog and layout, with the one place item codes print. */
export function CodesStore({ onLock }: { onLock: () => void }) {
  return (
    <ShowCodes.Provider value={true}>
      <div className="h-dvh bg-bg text-fg">
        <Prices
          onClose={onLock}
          title="Item codes"
          blurb="2222. Every product with its Canada Computers item code. Search by name, item code (part of one works) or ccId."
          placeholder="Item code like RTARU00314, a ccId, or a name"
        />
      </div>
    </ShowCodes.Provider>
  );
}
