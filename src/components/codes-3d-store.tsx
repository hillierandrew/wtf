import { ShowCodes } from "@/components/item-code";
import { PcBuilder } from "@/components/pc-builder";

/** Door 2223. A 3D-themed PC builder store. Same parts and codes as 2222, wrapped in a perspective 3D scene. */
export function Codes3dStore({ onLock }: { onLock: () => void }) {
  return (
    <ShowCodes.Provider value={true}>
      <div className="relative h-dvh w-full overflow-hidden bg-black">
        {/* 3D background scene */}
        <div
          className="absolute inset-0"
          style={{
            perspective: "1200px",
            transformStyle: "preserve-3d",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at center, #1a0a2e 0%, #0a0514 40%, #000 100%)",
              transform: "translateZ(-200px) scale(1.2)",
            }}
          />
          {/* Floating geometric shapes for 3D atmosphere */}
          <div
            className="absolute left-[10%] top-[15%] size-32 rounded-3xl border border-cyan-500/30 bg-cyan-500/5 backdrop-blur-sm"
            style={{
              transform: "translateZ(50px) rotateX(15deg) rotateY(-20deg)",
              animation: "float 8s ease-in-out infinite",
            }}
          />
          <div
            className="absolute right-[15%] top-[25%] size-24 rounded-full border border-magenta-500/40 bg-magenta-500/10"
            style={{
              transform: "translateZ(80px) rotateX(-10deg) rotateY(25deg)",
              animation: "float 10s ease-in-out infinite 1s",
            }}
          />
          <div
            className="absolute bottom-[20%] left-[20%] size-40 rounded-2xl border border-amber-500/20 bg-amber-500/5"
            style={{
              transform: "translateZ(30px) rotateX(5deg) rotateY(15deg)",
              animation: "float 12s ease-in-out infinite 2s",
            }}
          />
          <div
            className="absolute bottom-[30%] right-[10%] size-28 rounded-3xl border border-emerald-500/30 bg-emerald-500/5"
            style={{
              transform: "translateZ(60px) rotateX(-5deg) rotateY(-15deg)",
              animation: "float 9s ease-in-out infinite 0.5s",
            }}
          />
        </div>

        {/* The actual builder, lifted into 3D space */}
        <div
          className="relative z-10 h-full"
          style={{
            transform: "translateZ(20px)",
            transformStyle: "preserve-3d",
          }}
        >
          <div className="h-full origin-center" style={{ transform: "scale(0.98)" }}>
            <PcBuilder onLock={onLock} />
          </div>
        </div>

        {/* Overlay label */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-cyan-400/40 bg-black/60 px-4 py-1.5 text-xs tracking-[0.3em] text-cyan-300 backdrop-blur-md">
          STORE 2223 · 3D
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateZ(var(--tz, 50px)) translateY(0) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); }
          50% { transform: translateZ(var(--tz, 50px)) translateY(-12px) rotateX(calc(var(--rx, 0deg) + 4deg)) rotateY(calc(var(--ry, 0deg) + 6deg)); }
        }
      `}</style>
    </ShowCodes.Provider>
  );
}
