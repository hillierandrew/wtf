import { ShowCodes } from "@/components/item-code";
import { PcBuilder } from "@/components/pc-builder";
import { useEffect, useRef } from "react";

/** Door 2223. Deeper 3D-themed PC builder. Same full builder as 2222, floating inside a richer perspective scene with grid floor, orbiting shapes, and glows. */
export function Codes3dStore({ onLock }: { onLock: () => void }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    let frame = 0;
    const tick = () => {
      const t = performance.now() / 1000;
      el.style.setProperty("--scene-rot", `${Math.sin(t * 0.15) * 2}deg`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <ShowCodes.Provider value={true}>
      <div className="relative h-dvh w-full overflow-hidden bg-black text-white">
        {/* Deep 3D scene */}
        <div
          ref={sceneRef}
          className="absolute inset-0"
          style={{
            perspective: "1400px",
            perspectiveOrigin: "50% 45%",
            transformStyle: "preserve-3d",
          }}
        >
          {/* Far background */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 30%, #2a0a4a 0%, #0d0518 35%, #000 70%)",
              transform: "translateZ(-400px) scale(1.4)",
            }}
          />

          {/* Perspective grid floor */}
          <div
            className="absolute left-[-50%] top-[55%] h-[200%] w-[200%]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(0,255,255,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,255,255,0.15) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
              transform: "rotateX(72deg) translateZ(-80px)",
              transformOrigin: "center top",
              maskImage: "linear-gradient(to bottom, black 0%, transparent 70%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 70%)",
            }}
          />

          {/* Floating geometric shapes */}
          <div
            className="absolute left-[8%] top-[18%] size-36 rounded-3xl border border-cyan-400/40 bg-cyan-400/10 shadow-[0_0_40px_rgba(0,255,255,0.25)] backdrop-blur-sm"
            style={{
              transform: "translateZ(90px) rotateX(18deg) rotateY(-25deg)",
              animation: "float3d 9s ease-in-out infinite",
            }}
          />
          <div
            className="absolute right-[12%] top-[22%] size-28 rounded-full border border-fuchsia-500/50 bg-fuchsia-500/15 shadow-[0_0_50px_rgba(217,70,239,0.3)]"
            style={{
              transform: "translateZ(140px) rotateX(-12deg) rotateY(30deg)",
              animation: "float3d 11s ease-in-out infinite 0.8s",
            }}
          />
          <div
            className="absolute bottom-[22%] left-[18%] size-44 rounded-2xl border border-amber-400/30 bg-amber-400/8 shadow-[0_0_30px_rgba(251,191,36,0.2)]"
            style={{
              transform: "translateZ(60px) rotateX(8deg) rotateY(18deg)",
              animation: "float3d 13s ease-in-out infinite 1.6s",
            }}
          />
          <div
            className="absolute bottom-[28%] right-[8%] size-32 rounded-3xl border border-emerald-400/40 bg-emerald-400/10 shadow-[0_0_35px_rgba(52,211,153,0.25)]"
            style={{
              transform: "translateZ(110px) rotateX(-6deg) rotateY(-22deg)",
              animation: "float3d 10s ease-in-out infinite 0.4s",
            }}
          />
          <div
            className="absolute left-[45%] top-[8%] size-20 rounded-full border border-violet-400/40 bg-violet-400/10"
            style={{
              transform: "translateZ(180px)",
              animation: "float3d 8s ease-in-out infinite 2s",
            }}
          />

          {/* Glowing orbs */}
          <div className="absolute left-[25%] top-[40%] size-3 rounded-full bg-cyan-300 shadow-[0_0_20px_6px_rgba(0,255,255,0.6)]" style={{ transform: "translateZ(200px)", animation: "pulse 3s ease-in-out infinite" }} />
          <div className="absolute right-[30%] top-[35%] size-2 rounded-full bg-fuchsia-300 shadow-[0_0_16px_4px_rgba(217,70,239,0.7)]" style={{ transform: "translateZ(160px)", animation: "pulse 4s ease-in-out infinite 1s" }} />
          <div className="absolute left-[60%] bottom-[25%] size-2.5 rounded-full bg-amber-300 shadow-[0_0_18px_5px_rgba(251,191,36,0.5)]" style={{ transform: "translateZ(120px)", animation: "pulse 3.5s ease-in-out infinite 0.5s" }} />
        </div>

        {/* Builder panel, floating in the scene with a slight 3D tilt */}
        <div
          className="relative z-10 h-full"
          style={{
            transform: "translateZ(40px) rotateX(calc(var(--scene-rot, 0deg) * 0.3))",
            transformStyle: "preserve-3d",
            filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.6))",
          }}
        >
          <div className="h-full origin-center" style={{ transform: "scale(0.96)" }}>
            <PcBuilder onLock={onLock} />
          </div>
        </div>

        {/* Badge */}
        <div className="pointer-events-none absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-cyan-400/50 bg-black/70 px-5 py-2 text-[11px] font-medium tracking-[0.35em] text-cyan-200 shadow-[0_0_20px_rgba(0,255,255,0.3)] backdrop-blur-md">
          STORE 2223 · 3D
        </div>
      </div>

      <style>{`
        @keyframes float3d {
          0%, 100% { transform: translateZ(var(--tz, 100px)) translateY(0px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); }
          50% { transform: translateZ(var(--tz, 100px)) translateY(-18px) rotateX(calc(var(--rx, 0deg) + 6deg)) rotateY(calc(var(--ry, 0deg) + 8deg)); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.6; transform: translateZ(var(--tz, 150px)) scale(1); }
          50% { opacity: 1; transform: translateZ(var(--tz, 150px)) scale(1.4); }
        }
      `}</style>
    </ShowCodes.Provider>
  );
}
