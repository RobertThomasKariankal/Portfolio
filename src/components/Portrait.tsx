import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { gsap, prefersStill, ScrollTrigger } from "@/lib/motion";
import { StrokeField, type Cell } from "@/lib/strokes";
import { PORTRAIT_DATA, PORTRAIT_SIZE } from "@/lib/portrait-data";

const ramp = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

function readCells(): Cell[] {
  const raw = atob(PORTRAIT_DATA);
  const cells: Cell[] = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw.charCodeAt(i) - 1;
    if (v < 0) continue;
    const tone = (v >> 2) / 62;
    const y = (Math.floor(i / PORTRAIT_SIZE) + 0.5) / PORTRAIT_SIZE;
    // The shirt fades out towards the bottom, where the name sits
    const fade = 1 - ramp(y, 0.7, 0.97);
    cells.push({
      x: ((i % PORTRAIT_SIZE) + 0.5) / PORTRAIT_SIZE,
      y,
      turn: v & 3,
      dark: ramp(tone, 0.12, 0.92) ** 1.3 * fade,
      light: ramp(1 - tone, 0.08, 0.9) ** 1.2 * fade,
    });
  }
  return cells;
}

const Portrait = () => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const field = useRef<StrokeField>();
  const lens = useRef({ x: 0.5, y: 0.45, r: 0 });
  const [shown, setShown] = useState(false);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const el = box.current!;
    const still = prefersStill();
    const f = new StrokeField(canvas.current!, readCells(), {
      pitch: 1 / PORTRAIT_SIZE,
      origin: [0.47, 0.34],
      reach: Math.max(90, el.clientWidth * 0.2),
      still,
      onSettled: () => f.wave(0.47, 0.34, 0.5),
    });
    field.current = f;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      f.point(e.clientX - r.left, e.clientY - r.top);
    };
    const out = () => f.release();
    const lift = (e: PointerEvent) => e.pointerType !== "mouse" && out();
    const hero = el.closest("section")!;
    if (!still) {
      hero.addEventListener("pointermove", move);
      hero.addEventListener("pointerleave", out);
      hero.addEventListener("pointercancel", out);
      hero.addEventListener("pointerup", lift);
    }
    const st = ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom top",
      onUpdate: (s) => f.exit(s.progress),
    });
    return () => {
      st.kill();
      f.destroy();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", out);
      hero.removeEventListener("pointercancel", out);
      hero.removeEventListener("pointerup", lift);
    };
  }, []);

  useEffect(() => {
    // next-themes updates the class on <html> first, then this runs
    requestAnimationFrame(() => field.current?.readInks());
  }, [resolvedTheme]);

  const toggle = (e: React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect();
    const l = lens.current;
    // Keyboard presses have no position, so those open from the face
    if (e.detail && !shown) {
      l.x = (e.clientX - r.left) / r.width;
      l.y = (e.clientY - r.top) / r.height;
    }
    if (!shown) field.current?.wave(l.x, l.y, 0.8);
    setShown(!shown);
    gsap.to(l, {
      r: shown ? 0 : 1.35,
      duration: prefersStill() ? 0 : shown ? 0.9 : 1.7,
      ease: "power1.inOut",
      overwrite: true,
      onUpdate: () => {
        const img = photo.current!;
        img.style.setProperty("--x", `${l.x * 100}%`);
        img.style.setProperty("--y", `${l.y * 100}%`);
        img.style.setProperty("--r", `${l.r * r.width}px`);
        field.current?.open(l.x, l.y, l.r);
      },
    });
  };

  return (
    <div ref={box} className="portrait">
      <img ref={photo} src="/robert-cutout.webp" alt="" width={960} height={960} className="portrait-photo" />
      <canvas ref={canvas} className="portrait-strokes" aria-hidden="true" />
      <button type="button" className="portrait-button" onClick={toggle} aria-pressed={shown}>
        <span>{shown ? "Back to strokes" : "Show the photo"}</span>
      </button>
    </div>
  );
};

export default Portrait;
