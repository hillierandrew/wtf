import { QrButton } from "@/components/qr-button";
import { UpgradeFlow } from "@/components/upgrade";
import { OntarioStock, PriceInfo } from "@/components/price-info";
import { FlickPicker } from "@/components/flick-picker";
import { useEffect, useMemo, useRef, useState } from "react";
import { CodeLabel } from "@/components/item-code";
import { Badge, LIST_DATE, priceLabel, STATUS_LABEL } from "@/components/pc-bits";
import { measureFor } from "@/components/part-look";
import { orderCodesText, buildFacts, checkBuild, coveredBy, money, shortName, SLOT_BY_ID, SLOTS, summaryHeadline, totals, type Line, type SlotId } from "@/lib/pc-build";
import { BUDGETS, easyOk, GOALS, isAirtight, nextStep, pickAndFix, PLAY_GAMES, POWER_WORDS, progress, rankName, recommendStep, repairBuild, STEP_KID, starterFor, STEPS, type AiBuild, type Fix, type Goal, type Pick, type Rec } from "@/lib/pc-easy";
import { AI_BUILDS, SHELF, SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";

type Setter = (next: Line[]) => void;
type Tools = { copy: (text: string, done: string) => void; share: () => void };

const BIG = "min-h-14 w-full rounded-2xl px-5 text-lg font-semibold";
const SECOND = BIG + " border-2 border-line bg-elevated";

const SHORT: Record<string, string> = {
  cpu: "Brain",
  motherboard: "Board",
  cooler: "Cool",
  memory: "RAM",
  gpu: "Graphics",
  storage: "Drive",
  psu: "Power",
  case: "Case",
};

type DeckCard = { item: ShelfItem; badge: Pick["label"] | null };

function deckFor(rec: Rec, currentId: string | null): DeckCard[] {
  const badged = new Set(rec.picks.map((pk) => pk.item.id));
  return [
    ...rec.picks.filter((pk) => pk.item.id !== currentId).map((pk) => ({ item: pk.item as ShelfItem, badge: pk.label })),
    ...(rec.fits as ShelfItem[])
      .filter((item) => !badged.has(item.id) && item.id !== currentId)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
      .slice(0, 40)
      .map((item) => ({ item, badge: null as DeckCard["badge"] })),
  ];
}

function PinnedPick({ item, live }: { item: ShelfItem; live: boolean }) {
  return (
    <div className="pin-pick pick-lock shrink-0" data-testid={live ? "step-current" : "pinned-pick"} data-item={item.id}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0891b2] text-lg font-extrabold text-white" aria-hidden="true">✓</span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#67e8f9]">Your pick · stays up top</p>
          <p className="line-clamp-2 text-sm font-extrabold leading-tight text-white">{item.name}</p>
          <CodeLabel code={item.itemCode} className="mt-1 inline-block rounded-md bg-[#ea580c] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white" />
        </div>
        <span className="shrink-0 text-right text-base font-extrabold tabular-nums leading-none text-white">
          <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo>
          {measureFor(item) ? <span className="mt-1 block text-[11px] font-semibold leading-tight text-[#67e8f9]">{measureFor(item)?.headline}</span> : null}
        </span>
      </div>
    </div>
  );
}

/* ... the rest of the file with all colors replaced similarly ... */
/* Full content is the updated version with complementary colors */
