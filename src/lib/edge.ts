/**
 * Rounded-corner and cut-out room for phones.
 *
 * The page asks for the whole screen (viewport-fit=cover) and CSS pads with env(safe-area-inset-*).
 * That is not enough on its own: inside the drew.wtf frameset (and in plain full-screen web views) the
 * insets read 0 even though the page really does run under the rounded corners, the Dynamic Island and
 * the home indicator. So when this page fills a phone's whole screen, mark <html data-edge="full"> and
 * let styles.css use generous fixed insets (sized for the iPhone Pro Max line) when env() gives less.
 */
function update() {
  const root = document.documentElement;
  const phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) <= 500;
  const portrait = window.innerHeight >= window.innerWidth;
  const across = portrait ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  const down = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  // CSS pixels per screen point. 1 normally. A page with no viewport meta (the drew.wtf frameset) is laid out
  // about 980 wide and shrunk to fit, so one point is then more than one CSS pixel and insets must grow to match.
  const scale = window.innerWidth / across;
  const full = phone && scale >= 0.98 && scale <= 4 && Math.abs(window.innerHeight / scale - down) <= 2;
  if (full) {
    root.dataset.edge = "full";
    if (scale > 1.02) root.style.setProperty("--pt", scale.toFixed(3));
    else root.style.removeProperty("--pt");
  } else {
    delete root.dataset.edge;
    root.style.removeProperty("--pt");
  }
}

let started = false;
export function startEdge() {
  if (started || typeof window === "undefined") return;
  started = true;
  update();
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", update);
}

function solid(el: Element) {
  const colour = getComputedStyle(el).backgroundColor;
  const match = /rgba?\(([^)]+)\)/.exec(colour);
  if (!match) return null;
  const parts = match[1].split(/[ ,/]+/).filter(Boolean);
  const alpha = parts.length > 3 ? parseFloat(parts[3]) : 1;
  return alpha >= 0.5 ? colour : null;
}

function colourAt(slot: HTMLElement, x: number, y: number) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el === slot || !slot.contains(el) || el.closest(".bag-dock, [role=dialog]")) continue;
    const colour = solid(el);
    if (colour) return colour;
  }
  return null;
}

/** Paint the padding strips around a page with the page's own background so the inset blends in. */
export function watchEdges(slot: HTMLElement) {
  let frame = 0;
  function run() {
    frame = 0;
    const style = getComputedStyle(slot);
    const rect = slot.getBoundingClientRect();
    const left = parseFloat(style.paddingLeft) || 0;
    const right = parseFloat(style.paddingRight) || 0;
    const bottom = parseFloat(style.paddingBottom) || 0;
    const middle = rect.top + rect.height / 2;
    const found: [string, string | null][] = [
      ["--edge-side", left > 0 ? colourAt(slot, rect.left + left + 1, middle) : null],
      ["--edge-right", right > 0 ? colourAt(slot, rect.right - right - 1, middle) : null],
      ["--edge-bottom", bottom > 0 ? colourAt(slot, rect.left + rect.width / 2, rect.bottom - bottom - 1) : null],
    ];
    for (const [name, colour] of found) {
      if (colour) slot.style.setProperty(name, colour);
      else slot.style.removeProperty(name);
    }
  }
  const later = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };
  const seen = new MutationObserver(later);
  seen.observe(slot, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", later);
  later();
  return () => {
    seen.disconnect();
    window.removeEventListener("resize", later);
    if (frame) cancelAnimationFrame(frame);
  };
}
