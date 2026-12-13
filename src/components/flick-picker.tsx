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
 * Flick-to-pick: one big card per part in a horizontal scroll-snap strip, the next card peeking in.
 * Swipe (momentum + snap), tap a card, or press its big button to pick. Arrow buttons and ←/→ keys on desktop.
 */
export function FlickPicker<T>({
  cards,
  render,
  onPick,
  pickLabel,
  isPicked,
  testid = "flick",
  label,
}: {
  cards: FlickCard<T>[];
  render: (item: T, index: number, active: boolean) => ReactNode;
  onPick: (item: T) => void;
  pickLabel: (item: T, index: number) => string;
  isPicked?: (item: T) => boolean;
  testid?: string;
  label: string;
}) {
  const strip = useRef<HTMLDivElement | null>(null);
  const [at, setAt] = useState(0);
  const atRef = useRef(0);
  const frame = useRef(0);
  const keyOf = cards.map((c) => c.key).join("|");

  useEffect(() => {
    atRef.current = 0;
    setAt(0);
    strip.current?.scrollTo({ left: 0 });
  }, [keyOf]);

  const measure = useCallback(() => {
    frame.current = 0;
    const el = strip.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    kids.forEach((k, i) => {
      const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid);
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
    el.scrollTo({ left: kid.offsetLeft - (el.clientWidth - kid.offsetWidth) / 2, behavior: "smooth" });
  }, [cards.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(atRef.current + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(atRef.current - 1); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!cards.length) return null;
  const pick = (item: T, i: number) => {
    if (i !== atRef.current) { go(i); return; }
    if (isPicked?.(item)) return;
    buzz(18);
    onPick(item);
  };

  return (
    <section className="relative -mx-4" aria-roledescription="carousel" aria-label={label} data-testid={testid} data-index={at} data-count={cards.length}>
      <div
        ref={strip}
        onScroll={onScroll}
        className="flick-strip flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-[8vw] pb-2 pt-1 sm:px-[calc(50%-15rem)]"
        data-testid={testid + "-strip"}
      >
        {cards.map((c, i) => {
          const active = i === at;
          const picked = isPicked?.(c.item) ?? false;
          return (
            <div
              key={c.key}
              role="group"
              aria-roledescription="slide"
              aria-label={(i + 1) + " of " + cards.length}
              className={"flick-card w-[84vw] max-w-[30rem] shrink-0 snap-center transition-[transform,opacity] duration-200 " + (active ? "opacity-100" : "scale-[0.96] opacity-70")}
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
                className={"mt-2 flex min-h-[56px] w-full items-center justify-center rounded-2xl px-4 text-lg font-extrabold shadow-[0_4px_0_rgba(0,0,0,0.3)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.3)] disabled:opacity-50 " + (active ? "bg-[#f8d000] text-[#01155a]" : "bg-[#1b4ac5] text-white")}
                data-testid={testid + "-pick"}
              >
                {picked ? "Picked ✓" : active ? pickLabel(c.item, i) : "Show this one"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex items-center justify-center gap-3 px-4">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous part" className="flex size-11 items-center justify-center rounded-full border-2 border-line bg-elevated text-xl font-bold disabled:opacity-30" data-testid={testid + "-prev"}>‹</button>
        <div className="flex min-w-[6.5rem] flex-col items-center">
          <span className="text-base font-extrabold tabular-nums" data-testid={testid + "-counter"} aria-live="polite">{at + 1} / {cards.length}</span>
          {cards.length <= 12 ? (
            <span className="mt-1 flex gap-1" aria-hidden="true">
              {cards.map((c, i) => <span key={c.key} className={"h-1.5 rounded-full transition-all " + (i === at ? "w-4 bg-[#1b4ac5]" : "w-1.5 bg-line")} />)}
            </span>
          ) : (
            <span className="text-xs text-muted">swipe for more</span>
          )}
        </div>
        <button type="button" onClick={() => go(at + 1)} disabled={at >= cards.length - 1} aria-label="Next part" className="flex size-11 items-center justify-center rounded-full border-2 border-line bg-elevated text-xl font-bold disabled:opacity-30" data-testid={testid + "-next"}>›</button>
      </div>
    </section>
  );
}
