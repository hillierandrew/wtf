import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type FlickCard<T> = { key: string; item: T };

function buzz(ms: number) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
  } catch {
    /* no haptics here */
  }
}

/**
 * Flick-to-pick, vertical: one big card per part in a tall scroll list. It scrolls natively, so a flick of the thumb
 * keeps going on its own (momentum) and settles gently on a card (snap "proximity", never mandatory). The card in the
 * middle band is the selected one. Tap a card or its big button to pick. Up/down buttons, ↑/↓ keys and the mouse wheel work on desktop.
 * The list scrolls on its own and never chains into the page behind it.
 */
export function FlickPicker<T>({
  cards,
  render,
  onPick,
  pickLabel,
  isPicked,
  testid = "flick",
  label,
  hotkeys = true,
}: {
  cards: FlickCard<T>[];
  render: (item: T, index: number, active: boolean) => ReactNode;
  onPick: (item: T) => void;
  pickLabel: (item: T, index: number) => string;
  isPicked?: (item: T) => boolean;
  testid?: string;
  label: string;
  /** Only the category on screen should hear ↑/↓. Neighbours stay mounted for the sideways swipe. */
  hotkeys?: boolean;
}) {
  const strip = useRef<HTMLDivElement | null>(null);
  const [at, setAt] = useState(0);
  const atRef = useRef(0);
  const frame = useRef(0);
  const keyOf = cards.map((c) => c.key).join("|");

  useEffect(() => {
    atRef.current = 0;
    setAt(0);
    strip.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [keyOf]);

  // Spacers above and below the list are sized from the real card height, so the first and last card can sit in the middle.
  useEffect(() => {
    const el = strip.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !first) return;
    const set = () => el.style.setProperty("--card-h", first.offsetHeight + "px");
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(first);
    return () => ro.disconnect();
  }, [keyOf]);

  const measure = useCallback(() => {
    frame.current = 0;
    const el = strip.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const mid = el.scrollTop + el.clientHeight / 2;
    let best = 0;
    let dist = Infinity;
    kids.forEach((k, i) => {
      const d = Math.abs(k.offsetTop + k.offsetHeight / 2 - mid);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    if (best !== atRef.current) {
      atRef.current = best;
      setAt(best);
      buzz(6);
    }
  }, []);

  const onScroll = () => {
    if (!frame.current) frame.current = requestAnimationFrame(measure);
  };

  const go = useCallback((i: number) => {
    const el = strip.current;
    if (!el) return;
    const n = Math.max(0, Math.min(cards.length - 1, i));
    const kid = el.children[n] as HTMLElement | undefined;
    if (!kid) return;
    el.scrollTo({ top: kid.offsetTop - (el.clientHeight - kid.offsetHeight) / 2, behavior: "smooth" });
  }, [cards.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      if (!hotkeys) return;
      if (e.key === "ArrowDown") { e.preventDefault(); go(atRef.current + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); go(atRef.current - 1); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, hotkeys]);

  if (!cards.length) return null;
  const pick = (item: T, i: number) => {
    if (i !== atRef.current) { go(i); return; }
    if (isPicked?.(item)) return;
    buzz(18);
    onPick(item);
  };

  return (
    <section className="vpick relative flex min-h-0 flex-1 flex-col" aria-roledescription="carousel" aria-label={label} data-testid={testid} data-index={at} data-count={cards.length} data-axis="vertical">
      <div className="flex min-h-0 flex-1 gap-2">
        <div ref={strip} onScroll={onScroll} tabIndex={0} aria-label={label + ", scroll up or down"} className="vpick-strip min-h-0 min-w-0 flex-1" data-testid={testid + "-strip"}>
          {cards.map((c, i) => {
            const active = i === at;
            const picked = isPicked?.(c.item) ?? false;
            return (
              <div
                key={c.key}
                role="group"
                aria-roledescription="slide"
                aria-label={(i + 1) + " of " + cards.length}
                className={"flick-card vpick-card transition-[transform,opacity] duration-200 " + (active ? "opacity-100" : "scale-[0.95] opacity-60")}
                data-testid={testid + "-card"}
                data-active={active ? "true" : "false"}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("button, a, [role=button], [role=radio]")) return;
                  pick(c.item, i);
                }}
              >
                {render(c.item, i, active)}
                <button
                  type="button"
                  onClick={() => pick(c.item, i)}
                  disabled={picked}
                  className={"mt-2 flex min-h-[56px] [@media(max-height:520px)]:mt-1 [@media(max-height:520px)]:min-h-[44px] w-full items-center justify-center rounded-2xl px-4 text-lg font-extrabold shadow-[0_4px_0_rgba(0,0,0,0.3)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.3)] disabled:opacity-50 " + (active ? "bg-[#dc2626] text-white" : "bg-[#15803d] text-white")}
                  data-testid={testid + "-pick"}
                >
                  {picked ? "Picked ✓" : active ? pickLabel(c.item, i) : "Show this one"}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex w-[3.75rem] shrink-0 flex-col items-center justify-between gap-2 py-1">
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous part" className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#14301f] text-2xl font-bold text-[#bbf7d0] active:translate-y-[2px] disabled:opacity-30" data-testid={testid + "-prev"}>▲</button>
          <div className="flex flex-col items-center text-center">
            <span className="text-base font-extrabold leading-tight tabular-nums" data-testid={testid + "-counter"} aria-live="polite">{at + 1} / {cards.length}</span>
            <span className="flick-caption mt-0.5 text-[0.65rem] leading-tight text-muted">flick<br />up or down</span>
          </div>
          <button type="button" onClick={() => go(at + 1)} disabled={at >= cards.length - 1} aria-label="Next part" className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#14301f] text-2xl font-bold text-[#bbf7d0] active:translate-y-[2px] disabled:opacity-30" data-testid={testid + "-next"}>▼</button>
        </div>
      </div>
    </section>
  );
}
