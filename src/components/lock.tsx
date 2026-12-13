import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState } from "react";
import { Jellyfish } from "@/components/jellyfish";
import { Mushrooms } from "@/components/mushrooms";
import { startEdge } from "@/lib/edge";

startEdge();

const CODE = "1234";
const WEB = "6969";
const PHONE = "5678";
const STORE = "7777";
const SHOW = "6767";
const MIND = "6666";
const ZERO = "0000";
const FIT = "2000";
const CODES = "2222";
const Storefront = lazy(() => import("@/components/storefront").then((mod) => ({ default: mod.Storefront })));
const Phone = lazy(() => import("@/components/phone").then((mod) => ({ default: mod.Phone })));
const GlassStore = lazy(() => import("@/components/glass-store").then((mod) => ({ default: mod.GlassStore })));
const Spread = lazy(() => import("@/components/spread").then((mod) => ({ default: mod.Spread })));
const Zero = lazy(() => import("@/components/zero").then((mod) => ({ default: mod.Zero })));
const Fit = lazy(() => import("@/components/fit").then((mod) => ({ default: mod.Fit })));
const CodesStore = lazy(() => import("@/components/codes-store").then((mod) => ({ default: mod.CodesStore })));
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"] as const;

export const DoorLock = createContext<() => void>(() => {});
export function useDoorLock() {
  return useContext(DoorLock);
}

function tone(kind: "tap" | "no" | "yes") {
  try {
    const ctx = new AudioContext();
    const note = ctx.createOscillator();
    const gain = ctx.createGain();
    note.type = "square";
    note.frequency.value = kind === "no" ? 180 : kind === "yes" ? 880 : 660;
    gain.gain.value = 0.03;
    note.connect(gain);
    gain.connect(ctx.destination);
    note.start();
    note.stop(ctx.currentTime + (kind === "yes" ? 0.12 : 0.05));
    note.onended = () => void ctx.close();
  } catch {
    /* a quiet keypad is fine */
  }
}

type Door = "wait" | "closed" | "site" | "phone" | "store" | "glass" | "spread" | "zero" | "fit" | "codes";

export function Gate({ children }: { children: React.ReactNode }) {
  const [door, setDoor] = useState<Door>("closed");
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("drew-gate");
      setDoor(saved === "codes" ? "codes" : saved === "fit" ? "fit" : saved === "zero" ? "zero" : saved === "spread" ? "spread" : saved === "glass" ? "glass" : saved === "store" ? "store" : saved === "phone" ? "phone" : saved === "1" ? "site" : "closed");
    } catch {
      setDoor("closed");
    }
  }, []);

  useEffect(() => {
    if (!show) return;
    const timer = window.setTimeout(() => setShow(false), 900);
    return () => window.clearTimeout(timer);
  }, [show]);

  function enter(next: Exclude<Door, "wait" | "closed">, intro = false) {
    try {
      sessionStorage.setItem("drew-gate", next === "site" ? "1" : next);
    } catch {
      /* the door still opens for this visit */
    }
    setShow(intro);
    setDoor(next);
  }

  function lock() {
    try {
      sessionStorage.removeItem("drew-gate");
    } catch {
      /* still returns to the keypad */
    }
    setShow(false);
    setDoor("closed");
  }

  if (door === "wait") return <div className="min-h-dvh bg-[#141210]" />;
  if (door === "fit") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <Fit onLock={lock} />
      </Suspense>
    );
  }

  if (door === "codes") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <CodesStore onLock={lock} />
      </Suspense>
    );
  }

  if (door === "zero") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <Zero onLock={lock} />
      </Suspense>
    );
  }

  if (door === "spread") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#07110c]" />}>
        <Spread onLock={lock} />
      </Suspense>
    );
  }

  if (door === "glass") {
    return (
      <>
        <Suspense fallback={<div className="min-h-dvh bg-[#f2f2f7]" />}>
          <GlassStore onLock={lock} />
        </Suspense>
        {show ? <Pop /> : null}
      </>
    );
  }

  if (door === "store") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#fafafa]" />}>
        <Storefront onLock={lock} />
      </Suspense>
    );
  }

  if (door === "phone") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#f2f2f7]" />}>
        <Phone onLock={lock} />
      </Suspense>
    );
  }
  if (door === "closed") return <Lock onOpen={enter} />;
  return <DoorLock.Provider value={lock}>{children}</DoorLock.Provider>;
}

function fromKey(event: KeyboardEvent): string | null {
  if (event.repeat) return null;
  if (/^Numpad[0-9]$/.test(event.code)) return event.code.slice(6);
  if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
  if (event.key >= "0" && event.key <= "9") return event.key;
  if (event.code === "NumpadEnter" || event.key === "Enter" || event.key === "#") return "#";
  if (event.key === "Backspace" || event.key === "Escape" || event.code === "NumpadDecimal") return "C";
  return null;
}

function Pop() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f2f2f7] text-[#1c1c1e]" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif' }}>
      <p className="text-[17px] font-medium text-[#8e8e93]">6767</p>
      <p className="mt-1 text-[56px] font-semibold tracking-tight">Store</p>
    </div>
  );
}

function playUwu() {
  const audio = new Audio(`${import.meta.env.BASE_URL}uwu.mp3`);
  audio.volume = 0.9;
  void audio.play().catch(() => {});
}

function Lock({ onOpen }: { onOpen: (next: Exclude<Door, "wait" | "closed">, intro?: boolean) => void }) {
  const [digits, setDigits] = useState("");
  const [state, setState] = useState<"armed" | "denied" | "open">("armed");
  const [showPad, setShowPad] = useState(true);
  const digitsRef = useRef("");
  const busy = useRef(false);

  function decide(value: string) {
    if (busy.current) return;
    busy.current = true;
    if (value === SHOW) {
      setState("open");
      onOpen("glass", true);
      return;
    }
    if (value === MIND) {
      setState("open");
      tone("yes");
      window.setTimeout(() => onOpen("spread"), 280);
      return;
    }
    if (value === ZERO) {
      setState("open");
      tone("yes");
      window.setTimeout(() => onOpen("zero"), 280);
      return;
    }
    if (value === CODES) {
      setState("open");
      tone("yes");
      window.setTimeout(() => onOpen("codes"), 280);
      return;
    }
    if (value === FIT) {
      setState("open");
      tone("yes");
      window.setTimeout(() => onOpen("fit"), 280);
      return;
    }
    if (value === CODE || value === WEB || value === PHONE || value === STORE) {
      setState("open");
      tone("yes");
      window.setTimeout(() => onOpen(value === STORE ? "store" : value === PHONE ? "phone" : "site"), 480);
      return;
    }
    setState("denied");
    tone("no");
    window.setTimeout(() => {
      digitsRef.current = "";
      setDigits("");
      setState("armed");
      busy.current = false;
    }, 650);
  }

  function press(key: string) {
    if (busy.current) return;
    if (key === "C") {
      digitsRef.current = "";
      setDigits("");
      tone("tap");
      return;
    }
    if (key === "OK" || key === "#") {
      tone("tap");
      decide(digitsRef.current);
      return;
    }
    const next = (digitsRef.current + key).slice(0, 4);
    digitsRef.current = next;
    setDigits(next);
    if (SHOW.startsWith(next)) playUwu();
    else tone("tap");
    if (next === SHOW) decide(SHOW);
    else if (next.length === 4) window.setTimeout(() => decide(next), 140);
  }

  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    field.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const key = fromKey(event);
      if (!key) return;
      event.preventDefault();
      press(key);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const label = state === "open" ? "OPEN" : state === "denied" ? "WRONG CODE" : "ARMED";

  const host = useRef<HTMLDivElement>(null);
  const ink = "hsl(var(--mush, 280) 95% 72%)";
  const edge = "hsl(var(--mush, 280) 88% 58%)";
  const fill = "hsl(var(--mush, 280) 42% 14% / 0.82)";

  return (
    <div ref={host} className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-white pb-[max(2rem,var(--sa-b))] pl-[max(1rem,var(--sa-l))] pr-[max(1rem,var(--sa-r))] pt-[max(2rem,var(--sa-t))] text-black" style={{ ["--mush" as string]: "40", filter: "invert(1) hue-rotate(180deg)" }}>
      <Mushrooms host={host} />
      <Jellyfish host={host} />
      <button type="button" onClick={() => setShowPad((v) => !v)} className="absolute right-[max(1rem,var(--sa-r))] top-[max(1rem,var(--sa-t))] z-20 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-black shadow">
        {showPad ? "Hide keypad" : "Show keypad"}
      </button>
      <div className={`lock-card relative z-10 w-full max-w-sm rounded-[2rem] border-2 p-5 backdrop-blur-md ${state === "denied" ? "lock-shake" : ""}`} style={{ borderColor: edge, background: "hsl(var(--mush, 280) 40% 8% / 0.55)", boxShadow: "0 0 36px hsl(var(--mush, 280) 90% 50% / 0.45)" }}>
        <div className="flex items-center justify-between px-1">
          <p className="text-sm font-medium tracking-[0.28em]" style={{ color: ink }}>DOOR</p>
          <p className="flex items-center gap-2 text-xs tracking-[0.22em]" style={{ color: ink }}>
            <span className={`size-2.5 rounded-full ${state === "armed" ? "lock-pulse" : ""}`} style={{ background: state === "denied" ? "#fb7185" : edge }} />
            {label}
          </p>
        </div>
        <div className="mt-5 flex justify-center gap-3" aria-label="Code">
          {[0, 1, 2, 3].map((index) => (
            <span key={index} className="size-3 rounded-full border-2" style={{ borderColor: edge, background: index < digits.length ? ink : "transparent" }} />
          ))}
        </div>
        {showPad ? (
        <div className="mt-6 grid grid-cols-3 gap-3">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              aria-label={key === "C" ? "Clear" : key === "OK" ? "OK" : key}
              className="press flex h-16 items-center justify-center rounded-full border-2 text-2xl font-semibold active:translate-y-0.5"
              style={{ borderColor: edge, background: fill, color: ink, boxShadow: "0 0 0 3px hsl(var(--mush, 280) 30% 6%)" }}
            >
              {key}
            </button>
          ))}
        </div>
        ) : (
          <p className="mt-6 text-center text-sm opacity-70">Keypad hidden. Tap show to bring it back.</p>
        )}
        <p className="mt-5 text-center text-sm" style={{ color: ink }}>Enter the code. It opens on its own, or press OK.</p>
        <input
          ref={field}
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          aria-label="Type the code"
          value=""
          onChange={() => field.current?.focus()}
          className="sr-only"
        />
      </div>
    </div>
  );
}
