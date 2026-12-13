import { useEffect, useRef } from "react";
import { mountDoorAscii } from "@/components/door-ascii-engine.js";

// The uploaded "schroom.exe" ASCII art as the door-page background, in its own colours (no invert filter).
// The screen's CRT scanlines, glass glare and vignette come from the file too. Pointer-events are off so the
// keypad on top always receives clicks; the art's eye-follow and tap-for-spores listen on window instead.
export function DoorAscii() {
  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const screen = screenRef.current;
    const cv = canvasRef.current;
    if (!screen || !cv) return;
    return mountDoorAscii(screen, cv) as () => void;
  }, []);

  return (
    <div ref={screenRef} className="door-ascii pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  );
}
