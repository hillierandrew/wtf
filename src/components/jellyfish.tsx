import { useEffect, useRef, type RefObject } from "react";

// ASCII jellyfish across the top of the door page, drawn the same way as the mushrooms on the bottom:
// monospace glyphs from the same character ramp, bucketed into hue/lightness colours, with a blurred
// bloom copy blended on top with "screen". The host's invert filter turns the dark canvas colours into
// the light tie-dye look, so the palette below is written in pre-invert values like the mushrooms.
const CH = [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@", "o", "O", "0", "|", "!", "I", "/", "\\"];
const FONT = '"SF Mono",Menlo,Consolas,"Courier New",monospace';
const HB = 18;
const LB = 6;
const NB = HB * LB * 2;
const SATS = [58, 94];
const LIGHTS = [24, 36, 48, 60, 72, 86];

// x (fraction of width), bell radius (fraction of min side), tentacle length (in bell radii),
// hue offset, phase, bob speed, drift
const JF: number[][] = [
  [0.07, 0.075, 3.4, 190, 0.0, 0.9, 1],
  [0.24, 0.05, 4.2, 300, 1.7, 1.2, -1],
  [0.4, 0.09, 3.0, 270, 3.1, 0.8, 1],
  [0.58, 0.06, 4.6, 160, 4.4, 1.1, -1],
  [0.75, 0.085, 3.2, 320, 2.3, 0.85, 1],
  [0.92, 0.055, 4.0, 210, 5.2, 1.3, -1],
];

export function Jellyfish({ host }: { host: RefObject<HTMLDivElement | null> }) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = cvRef.current;
    const glow = glRef.current;
    const box = host.current;
    if (!cv || !glow || !box) return;
    const g = cv.getContext("2d");
    const gg = glow.getContext("2d");
    if (!g || !gg) return;
    const canvas: HTMLCanvasElement = cv;
    const bloom: HTMLCanvasElement = glow;
    const root: HTMLDivElement = box;
    const pen: CanvasRenderingContext2D = g;
    const bloomPen: CanvasRenderingContext2D = gg;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const { sin, cos, abs, floor, ceil, round, min, max, sqrt } = Math;
    let alive = true;
    let raf = 0;
    let W = 0;
    let H = 0;
    let fs = 14;
    let cw = 8;
    let ch = 16;
    let cols = 0;
    let rows = 0;
    let N = 0;
    let X = new Float32Array(0);
    let Y = new Float32Array(0);
    let BID = new Int16Array(0);
    let CID = new Uint8Array(0);
    let ORD = new Int32Array(0);
    const cnt = new Int32Array(NB);
    const off = new Int32Array(NB);
    const cur = new Int32Array(NB);
    let rz = true;
    let topRoom = 0;
    let last = 0;
    let t = 0;

    function resize() {
      const dpr = min(devicePixelRatio || 1, 2);
      W = root.clientWidth || window.innerWidth;
      H = root.clientHeight || window.innerHeight;
      canvas.width = floor(W * dpr);
      canvas.height = floor(H * dpr);
      bloom.width = max(2, floor(W / 5));
      bloom.height = max(2, floor(H / 5));
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      fs = max(11, min(18, round(min(W, H) / 55)), ceil(sqrt((W * H) / (16000 * 0.66))));
      pen.font = fs + "px " + FONT;
      pen.textBaseline = "top";
      pen.textAlign = "left";
      cw = pen.measureText("M").width;
      ch = fs * 1.1;
      cols = ceil(W / cw);
      rows = ceil(H / ch);
      N = cols * rows;
      X = new Float32Array(N);
      Y = new Float32Array(N);
      BID = new Int16Array(N);
      CID = new Uint8Array(N);
      ORD = new Int32Array(N);
      for (let r = 0, i = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++, i++) {
          X[i] = c * cw;
          Y[i] = r * ch;
        }
      }
      // Keep the jellyfish in the band above the door card so the keypad stays readable.
      const card = root.querySelector<HTMLElement>(".lock-card");
      const cardTop = card ? card.getBoundingClientRect().top - root.getBoundingClientRect().top : H * 0.3;
      topRoom = max(H * 0.12, cardTop - ch * 0.5);
      rz = false;
    }

    const bk = (h: number, L: number, S: number) => {
      let hb = floor(h / (360 / HB)) % HB;
      if (hb < 0) hb += HB;
      let lb = floor((L - 18) / 12);
      lb = lb < 0 ? 0 : lb > LB - 1 ? LB - 1 : lb;
      return ((hb * LB + lb) << 1) | (S >= 72 ? 1 : 0);
    };

    const NJ = JF.length;
    const CX = new Float32Array(NJ);
    const CY = new Float32Array(NJ);
    const RW = new Float32Array(NJ);
    const RH = new Float32Array(NJ);
    const TL = new Float32Array(NJ);
    const PU = new Float32Array(NJ);

    function frame(ms: number) {
      if (!alive) return;
      if (!still) raf = requestAnimationFrame(frame);
      const raw = (ms - last) / 1000 || 0.016;
      last = ms;
      if (rz) resize();
      if (!still) t += min(0.05, raw);
      const hue = parseFloat(root.style.getPropertyValue("--mush")) || 200;

      const base = min(W, H);
      const narrow = W < 640;
      for (let j = 0; j < NJ; j++) {
        const f = JF[j];
        // pulse: bell squeezes narrow and tall, then relaxes wide and flat (jet propulsion)
        const ph = t * f[5] * 1.6 + f[4];
        const p = 0.5 + 0.5 * sin(ph);
        const pulse = p * p;
        PU[j] = pulse;
        const size = f[1] * base * (narrow ? 1.7 : 1.2);
        RW[j] = size * (1.12 - 0.26 * pulse);
        RH[j] = size * 0.62 * (0.86 + 0.3 * pulse);
        // bob upward on the squeeze, sink slowly after
        const bob = -pulse * size * 0.45 + sin(t * 0.5 + f[4]) * size * 0.15;
        CY[j] = RH[j] * 1.15 + size * 0.55 + bob;
        CX[j] = f[0] * W + f[6] * sin(t * 0.23 + f[4]) * size * 0.6;
        // tentacles reach down but fade out before the door card
        TL[j] = min(f[2] * size * (1 + 0.18 * (1 - pulse)), max(size, topRoom - CY[j] + size * 0.6));
      }

      BID.fill(-1);
      for (let i = 0; i < N; i++) {
        const px = X[i] + cw * 0.5;
        const py = Y[i] + ch * 0.5;
        if (py > topRoom + base * 0.1) continue;
        let best = -1;
        let part = 0; // 1 bell, 2 rim, 3 tentacle, 4 oral arm
        let sh = 0;
        let u = 0;
        let q = 0;
        for (let j = 0; j < NJ; j++) {
          const dx = px - CX[j];
          const dy = py - CY[j];
          const rw = RW[j];
          const rh = RH[j];
          if (abs(dx) > rw * 1.6 || dy < -rh * 1.3 || dy > TL[j]) continue;
          const fade = 1 - max(0, py - topRoom * 0.86) / max(1, topRoom * 0.2);
          if (fade <= 0.05) continue;
          if (dy <= rh * 0.12) {
            const e = (dx * dx) / (rw * rw) + (dy * dy) / (rh * rh);
            if (e < 1) {
              best = j;
              part = 1;
              sh = 1 - e;
              u = dx / rw;
              q = dy / rh;
              break;
            }
            // scalloped rim just under the bell edge
            if (dy > -rh * 0.05 && abs(dx) < rw * 1.08) {
              const scallop = rh * 0.22 * (0.5 + 0.5 * cos((dx / rw) * Math.PI * 6));
              if (dy < rh * 0.12 + scallop) {
                best = j;
                part = 2;
                u = dx / rw;
                break;
              }
            }
          }
          if (dy > 0 && dy <= TL[j]) {
            q = dy / TL[j];
            // oral arms: two thicker frilly ribbons in the middle
            const sway = sin(q * 7 - t * 2.2 + JF[j][4] + PU[j] * 1.5) * rw * 0.22 * q;
            for (let a = -1; a <= 1 && part !== 4; a += 2) {
              const c = dx - a * rw * 0.2 - sway * 1.3;
              const w = rw * 0.13 * (1 - q * 0.6) * (1 + 0.5 * sin(q * 30 + t * 3 + a));
              if (abs(c) < w && q < 0.55) {
                best = j;
                part = 4;
                sh = 1 - abs(c) / w;
              }
            }
            if (part === 4) break;
            // thin tentacles spread from the rim
            for (let k = 0; k < 7; k++) {
              const root0 = ((k - 3) / 3) * rw * 0.88;
              const s = sin(q * (5 + (k % 3)) - t * (1.6 + 0.2 * k) + JF[j][4] + k * 0.9 + PU[j]);
              const c = dx - root0 * (1 + q * 0.35) - s * rw * (0.12 + 0.3 * q);
              const w = cw * 0.55;
              if (abs(c) < w) {
                best = j;
                part = 3;
                sh = 1 - q;
                u = k;
                break;
              }
            }
            if (part === 3) break;
          }
        }
        if (best < 0) continue;
        const j = best;
        const fade = 1 - max(0, py - topRoom * 0.86) / max(1, topRoom * 0.2);
        let hv = JF[j][3] + hue * 0.35;
        let lv = 50;
        let ci = 4;
        if (part === 1) {
          // tie-dye rings and spots inside the bell
          const ring = sin(sqrt(u * u + q * q) * 14 - t * 1.5 + j);
          const spot = sin(u * 7 + j * 2) * sin(q * 6 - j) > 0.72;
          hv += ring * 40 + q * 30;
          ci = spot ? 11 : 3 + floor(sh * 6);
          lv = 52 + sh * 30 + PU[j] * 8 + (spot ? 12 : 0);
          if (spot) hv += 120;
          if (sh > 0.86) ci = 9;
        } else if (part === 2) {
          ci = 5 + ((floor(u * 12) + j) & 1) * 8;
          lv = 62 + PU[j] * 12;
          hv += 60;
        } else if (part === 4) {
          ci = 12 + ((floor(py / ch) + j) & 1);
          lv = 54 + 26 * sh;
          hv += 90;
        } else {
          const k = floor(u);
          ci = sh > 0.8 ? 15 : (k & 1) ? 16 : 17;
          if (sin(py / ch * 1.3 + t * 3 + k) > 0.6) ci = 13;
          lv = 48 + 34 * sh;
          hv += k * 25 + (1 - sh) * 70;
        }
        lv *= 0.6 + 0.4 * fade;
        if (lv < 20) continue;
        BID[i] = bk(hv, lv, 94);
        CID[i] = min(17, ci);
      }

      // drifting space specks and bubbles rising past the jellyfish
      const specks = floor(W / 28);
      for (let s = 0; s < specks; s++) {
        const sy = topRoom - (((t * (0.04 + 0.015 * (s % 5)) + s * 0.173) % 1) * topRoom * 1.1);
        const sx = ((s * 0.618034) % 1) * W + sin(t * 0.8 + s) * cw * 1.5;
        const c = floor(sx / cw);
        const r = floor(sy / ch);
        if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const i = r * cols + c;
        if (BID[i] >= 0) continue;
        BID[i] = bk(hue + s * 29, 80, 94);
        CID[i] = s % 3 === 0 ? 12 : 1 + (s % 2);
      }

      cnt.fill(0);
      for (let i = 0; i < N; i++) {
        const id = BID[i];
        if (id >= 0) cnt[id]++;
      }
      let sum = 0;
      for (let b = 0; b < NB; b++) {
        off[b] = cur[b] = sum;
        sum += cnt[b];
      }
      for (let i = 0; i < N; i++) {
        const id = BID[i];
        if (id >= 0) ORD[cur[id]++] = i;
      }

      pen.clearRect(0, 0, W, H);
      for (let b = 0; b < NB; b++) {
        const n = cnt[b];
        if (!n) continue;
        const rest = b >> 1;
        pen.fillStyle = "hsl(" + ((rest / LB) | 0) * (360 / HB) + "," + SATS[b & 1] + "%," + LIGHTS[rest % LB] + "%)";
        for (let k = off[b], e = k + n; k < e; k++) {
          const i = ORD[k];
          pen.fillText(CH[CID[i]], X[i], Y[i]);
        }
      }
      bloomPen.clearRect(0, 0, bloom.width, bloom.height);
      bloomPen.drawImage(canvas, 0, 0, bloom.width, bloom.height);
    }

    const onResize = () => {
      rz = true;
      if (still) frame(last);
    };
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(frame);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [host]);

  return (
    <>
      <canvas ref={cvRef} className="pointer-events-none absolute inset-0 z-[1] h-full w-full" aria-hidden="true" />
      <canvas
        ref={glRef}
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
        style={{ filter: "blur(12px) brightness(1.7) saturate(1.7)", mixBlendMode: "screen", opacity: 0.9 }}
        aria-hidden="true"
      />
    </>
  );
}
