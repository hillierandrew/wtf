import { Component, createContext, lazy, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { DoorAscii } from "@/components/door-ascii";
import { startEdge } from "@/lib/edge";

startEdge();

import { DOOR_CODES, doorFor } from "@/lib/door-codes";

const SHOW = DOOR_CODES.SHOW;
const Storefront = lazy(() => import("@/components/storefront").then((mod) => ({ default: mod.Storefront })));
const Phone = lazy(() => import("@/components/phone").then((mod) => ({ default: mod.Phone })));
const GlassStore = lazy(() => import("@/components/glass-store").then((mod) => ({ default: mod.GlassStore })));
const Spread = lazy(() => import("@/components/spread").then((mod) => ({ default: mod.Spread })));
const Zero = lazy(() => import("@/components/zero").then((mod) => ({ default: mod.Zero })));
const Fit = lazy(() => import("@/components/fit").then((mod) => ({ default: mod.Fit })));
const CodesStore = lazy(() => import("@/components/codes-store").then((mod) => ({ default: mod.CodesStore })));
const Bots = lazy(() => import("@/components/bots").then((mod) => ({ default: mod.Bots })));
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

type Door = "wait" | "closed" | "site" | "phone" | "store" | "glass" | "spread" | "zero" | "fit" | "codes" | "bots";

export function Gate({ children }: { children: React.ReactNode }) {
  const [door, setDoor] = useState<Door>("closed");
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("drew-gate");
      setDoor(saved === "bots" ? "bots" : saved === "codes" ? "codes" : saved === "fit" ? "fit" : saved === "zero" ? "zero" : saved === "spread" ? "spread" : saved === "glass" ? "glass" : saved === "store" ? "store" : saved === "phone" ? "phone" : saved === "1" ? "site" : "closed");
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
  if (door === "bots") {
    return (
      <DoorBoundary name="1111" onLock={lock}>
        <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
          <Bots onLock={lock} />
        </Suspense>
      </DoorBoundary>
    );
  }

  if (door === "fit") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <Fit onLock={lock} />
      </Suspense>
    );
  }

  if (door === "codes") {
    return (
      <DoorBoundary name="2222" onLock={lock}>
        <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
          <CodesStore onLock={lock} />
        </Suspense>
      </DoorBoundary>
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
        <Suspense fallback={<div className="min-h-dvh bg-[#16181b]" />}>
          <GlassStore onLock={lock} />
        </Suspense>
        {show ? <Pop /> : null}
      </>
    );
  }

  if (door === "store") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#1f2226]" />}>
        <Storefront onLock={lock} />
      </Suspense>
    );
  }

  if (door === "phone") {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#16181b]" />}>
        <Phone onLock={lock} />
      </Suspense>
    );
  }
  if (door === "closed") return <Lock onOpen={enter} />;
  return <DoorLock.Provider value={lock}>{children}</DoorLock.Provider>;
}

function DoorBoundary({ name, onLock, children }: { name: string; onLock: () => void; children: ReactNode }) {
  return (
    <Catch onLock={onLock} name={name}>
      {children}
    </Catch>
  );
}

class Catch extends Component<{ name: string; onLock: () => void; children: ReactNode }, { error: string }> {
  state = { error: "" };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : "This store didn't open." };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-6 text-center text-fg">
        <p className="text-sm tracking-[0.22em] text-muted">STORE {this.props.name}</p>
        <p className="font-display text-2xl">This store didn't open.</p>
        <p className="max-w-sm text-sm text-muted">{this.state.error}</p>
        <button type="button" onClick={() => window.location.reload()} className="h-12 rounded-full bg-accent px-5 font-medium text-accent-fg">
          Try again
        </button>
        <button type="button" onClick={this.props.onLock} className="text-sm text-muted">
          Back to the door
        </button>
      </div>
    );
  }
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
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#16181b] text-[#ececec]" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif' }}>
      <p className="text-[17px] font-medium text-[#a7adb4]">{SHOW}</p>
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
    const store = doorFor(value);
    if (store === "glass") {
      setState("open");
      onOpen("glass", true);
      return;
    }
    if (store) {
      setState("open");
      tone("yes");
      const slow = store === "site" || store === "store" || store === "phone";
      window.setTimeout(() => onOpen(store), slow ? 480 : 280);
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
  const ink = "#f3d9ff";
  const edge = "#d946ef";
  const fill = "rgba(18, 8, 32, 0.72)";

  return (
    <div ref={host} className="relative flex h-dvh items-center justify-center overflow-hidden bg-[#050309] pb-[max(2rem,var(--sa-b))] pl-[max(1rem,var(--sa-l))] pr-[max(1rem,var(--sa-r))] pt-[max(2rem,var(--sa-t))] text-white">
      <DoorAscii />
      {state !== "open" && (
        <>
          <div className="pointer-events-none absolute left-1/4 top-1/3 z-30 text-6xl animate-bounce" style={{ animationDuration: "3s" }}>🤶</div>
          <div className="pointer-events-none absolute right-1/4 top-1/4 z-30 text-5xl animate-bounce" style={{ animationDuration: "4s", animationDelay: "0.5s" }}>🤶</div>
          <div className="pointer-events-none absolute left-1/3 bottom-1/3 z-30 text-7xl animate-bounce" style={{ animationDuration: "2.5s", animationDelay: "1s" }}>🤶</div>
          <div className="pointer-events-none absolute right-1/3 bottom-1/4 z-30 text-4xl animate-bounce" style={{ animationDuration: "3.5s", animationDelay: "0.2s" }}>🎅</div>
        </>
      )}
      <button type="button" onClick={() => setShowPad((v) => !v)} className="absolute right-[max(1rem,var(--sa-r))] top-[max(1rem,var(--sa-t))] z-20 rounded-full border border-[#c9a8ff]/50 bg-[#0b0614]/75 px-3 py-1 text-xs font-medium text-[#f0e6ff] shadow-[0_0_18px_rgba(255,0,200,0.35)] backdrop-blur-md">
        {showPad ? "Hide keypad" : "Show keypad"}
      </button>
      <div className={`lock-card relative z-10 w-full max-w-sm rounded-[2rem] border-2 p-5 backdrop-blur-md ${state === "denied" ? "lock-shake" : ""}`} style={{ borderColor: edge, background: "rgba(7, 3, 14, 0.62)", boxShadow: "0 0 36px rgba(217, 70, 239, 0.45), 0 0 90px rgba(0, 255, 220, 0.12)" }}>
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
              style={{ borderColor: edge, background: fill, color: ink, boxShadow: "0 0 0 3px rgba(5, 3, 9, 0.85)" }}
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
