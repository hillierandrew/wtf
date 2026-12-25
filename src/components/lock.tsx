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
const Codes3dStore = lazy(() => import("@/components/codes-3d-store").then((mod) => ({ default: mod.Codes3dStore })));
const Bots = lazy(() => import("@/components/bots").then((mod) => ({ default: mod.Bots })));
const ShutBox = lazy(() => import("@/components/shut-box").then((mod) => ({ default: mod.ShutBox })));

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

type Door = "wait" | "closed" | "site" | "phone" | "store" | "glass" | "spread" | "zero" | "fit" | "codes" | "codes3d" | "bots" | "box";

export function Gate({ children }: { children: React.ReactNode }) {
  const [door, setDoor] = useState<Door>("closed");
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("drew-gate");
      setDoor(
        saved === "box"
          ? "box"
          : saved === "bots"
            ? "bots"
            : saved === "codes3d"
              ? "codes3d"
              : saved === "codes"
                ? "codes"
                : saved === "fit"
                  ? "fit"
                  : saved === "zero"
                    ? "zero"
                    : saved === "spread"
                      ? "spread"
                      : saved === "glass"
                        ? "glass"
                        : saved === "store"
                          ? "store"
                          : saved === "phone"
                            ? "phone"
                            : saved === "1"
                              ? "site"
                              : "closed",
      );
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
  if (door === "box") {
    return (
      <DoorBoundary name="3333" onLock={lock}>
        <Suspense fallback={<div className="min-h-dvh bg-[#0a1f0a]" />}>
          <ShutBox onLock={lock} />
        </Suspense>
      </DoorBoundary>
    );
  }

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

  if (door === "codes3d") {
    return (
      <DoorBoundary name="2223" onLock={lock}>
        <Suspense fallback={<div className="min-h-dvh bg-black" />}>
          <Codes3dStore onLock={lock} />
        </Suspense>
      </DoorBoundary>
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

function DinoPage({ onUnlock }: { onUnlock: () => void }) {
  const [clicks, setClicks] = useState(0);

  function tapDino() {
    const next = clicks + 1;
    setClicks(next);
    if (next >= 5) onUnlock();
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white text-[#5f6368] font-sans select-none">
      <div className="text-center">
        <p className="text-[22px] font-normal text-[#202124]">No internet</p>
        <p className="mt-2 text-sm">Try:</p>
        <ul className="mt-1 text-sm list-disc list-inside text-left max-w-xs mx-auto">
          <li>Checking the network cables, modem, and router</li>
          <li>Reconnecting to Wi-Fi</li>
          <li>Running Windows Network Diagnostics</li>
        </ul>
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={tapDino}
            className="cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
            aria-label="Dinosaur"
          >
            <svg width="80" height="80" viewBox="0 0 40 40" className="pixelated" style={{ imageRendering: "pixelated" }}>
              <rect x="8" y="12" width="4" height="4" fill="#535353" />
              <rect x="12" y="8" width="4" height="4" fill="#535353" />
              <rect x="16" y="8" width="8" height="4" fill="#535353" />
              <rect x="24" y="12" width="4" height="4" fill="#535353" />
              <rect x="28" y="16" width="4" height="4" fill="#535353" />
              <rect x="12" y="16" width="4" height="4" fill="#535353" />
              <rect x="16" y="16" width="4" height="4" fill="#535353" />
              <rect x="20" y="16" width="4" height="4" fill="#535353" />
              <rect x="12" y="20" width="4" height="4" fill="#535353" />
              <rect x="16" y="20" width="4" height="4" fill="#535353" />
              <rect x="20" y="20" width="4" height="4" fill="#535353" />
              <rect x="8" y="24" width="4" height="4" fill="#535353" />
              <rect x="12" y="24" width="4" height="4" fill="#535353" />
              <rect x="16" y="24" width="4" height="4" fill="#535353" />
              <rect x="20" y="24" width="4" height="4" fill="#535353" />
              <rect x="8" y="28" width="4" height="4" fill="#535353" />
              <rect x="12" y="28" width="4" height="4" fill="#535353" />
              <rect x="16" y="32" width="4" height="4" fill="#535353" />
              <rect x="20" y="32" width="4" height="4" fill="#535353" />
              <rect x="24" y="28" width="4" height="4" fill="#535353" />
              <rect x="28" y="24" width="4" height="4" fill="#535353" />
              <rect x="32" y="20" width="4" height="4" fill="#535353" />
            </svg>
          </button>
          <div>
            <p className="text-sm">ERR_INTERNET_DISCONNECTED</p>
            <button type="button" className="mt-4 rounded border border-[#dadce0] bg-[#f8f9fa] px-4 py-2 text-sm text-[#1a73e8] hover:bg-[#f1f3f4]">
              Try again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Lock({ onOpen }: { onOpen: (next: Exclude<Door, "wait" | "closed">, intro?: boolean) => void }) {
  const [digits, setDigits] = useState("");
  const [state, setState] = useState<"armed" | "denied" | "open">("armed");
  const [unlocked, setUnlocked] = useState(false);
  const digitsRef = useRef("");
  const busy = useRef(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("drew-dino") === "1") setUnlocked(true);
    } catch {}
  }, []);

  function unlock() {
    try {
      sessionStorage.setItem("drew-dino", "1");
    } catch {}
    setUnlocked(true);
  }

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
    if (unlocked) field.current?.focus();
  }, [unlocked]);

  useEffect(() => {
    if (!unlocked) return;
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

  if (!unlocked) {
    return <DinoPage onUnlock={unlock} />;
  }

  return (
    <div ref={host} className="relative flex h-dvh items-center justify-center overflow-hidden bg-[#050309] pb-[max(2rem,var(--sa-b))] pl-[max(1rem,var(--sa-l))] pr-[max(1rem,var(--sa-r))] pt-[max(2rem,var(--sa-t))] text-white">
      <DoorAscii />
      {state !== "open" && (
        <>
          <div className="pointer-events-none absolute left-1/4 top-1/3 z-30 text-6xl animate-bounce" style={{ animationDuration: "3s" }}>🎅‍♀️</div>
          <div className="pointer-events-none absolute right-1/4 top-1/4 z-30 text-5xl animate-bounce" style={{ animationDuration: "4s", animationDelay: "0.5s" }}>🎅‍♀️</div>
          <div className="pointer-events-none absolute left-1/3 bottom-1/3 z-30 text-7xl animate-bounce" style={{ animationDuration: "2.5s", animationDelay: "1s" }}>🎅‍♀️</div>
          <div className="pointer-events-none absolute right-1/3 bottom-1/4 z-30 text-4xl animate-bounce" style={{ animationDuration: "3.5s", animationDelay: "0.2s" }}>🎅</div>
        </>
      )}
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
        <p className="mt-6 text-center text-sm" style={{ color: ink }}>Type the code on the keyboard. Number keys work. Backspace clears.</p>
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
