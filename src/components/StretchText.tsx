import { useEffect, useRef } from "react";
import { prefersStill } from "@/lib/motion";

// A line of type that always fills its column exactly. Each letter carries its
// own width. A letter near the pointer widens and the others give way.

const MIN = 62;
const MAX = 125;
const REST = 0.5;
// Archivo is drawn at 62, 100 and 125 percent, so letter widths bend at 100
const KNEE = (100 - MIN) / (MAX - MIN);

interface Props {
  text: string;
  className?: string;
  /** Seconds to wait before the letters open up */
  delay?: number;
}

const StretchText = ({ text, className = "", delay = 0 }: Props) => {
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const letters = Array.from(el.children) as HTMLElement[];
    const n = letters.length;
    const still = prefersStill();
    let narrow: number[] = [];
    let normal: number[] = [];
    let wide: number[] = [];
    let mids: number[] = [];
    let size = 0;
    let room = 0;
    let raf = 0;
    let start = 0;
    let pointer: number | null = null;
    let dead = false;
    const now = letters.map(() => (still ? REST : 0));
    const goal = letters.map(() => REST);

    const setWidth = (i: number, v: number) => {
      letters[i].style.fontStretch = `${(MIN + (MAX - MIN) * v).toFixed(2)}%`;
    };
    /** Width of letter i at stretch v, as a share of the font size */
    const width = (i: number, v: number) =>
      v < KNEE
        ? narrow[i] + ((normal[i] - narrow[i]) * v) / KNEE
        : normal[i] + ((wide[i] - normal[i]) * (v - KNEE)) / (1 - KNEE);
    const measure = () => {
      room = el.clientWidth;
      el.style.fontSize = "200px";
      const at = (v: number) => {
        letters.forEach((_, i) => setWidth(i, v));
        return letters.map((l) => l.getBoundingClientRect().width / 200);
      };
      narrow = at(0);
      normal = at(KNEE);
      wide = at(1);
      const rest = letters.reduce((s, _, i) => s + width(i, REST), 0);
      size = room / rest;
      el.style.fontSize = `${size}px`;
      let x = 0;
      mids = letters.map((_, i) => {
        const w = width(i, REST) * size;
        x += w;
        return x - w / 2;
      });
      now.forEach((v, i) => setWidth(i, v));
    };

    /** Shift every letter by the same amount until the line fits again */
    const fit = (want: number[]) => {
      let lo = -1;
      let hi = 1;
      const total = (shift: number) =>
        want.reduce((s, v, i) => s + width(i, Math.max(0, Math.min(1, v + shift))) * size, 0);
      for (let k = 0; k < 14; k++) {
        const mid = (lo + hi) / 2;
        if (total(mid) > room) hi = mid;
        else lo = mid;
      }
      return want.map((v) => Math.max(0, Math.min(1, v + lo)));
    };

    const tick = (t: number) => {
      raf = 0;
      start ||= t;
      const age = (t - start) / 1000 - delay;
      if (pointer !== null) {
        const near = room * 0.16;
        fit(mids.map((m) => REST + 0.75 * Math.exp(-(((m - pointer!) / near) ** 2)))).forEach((v, i) => (goal[i] = v));
      } else goal.fill(REST);
      let moving = 0;
      for (let i = 0; i < n; i++) {
        const open = age - i * 0.045;
        const to = open < 0 ? 0 : goal[i];
        const d = to - now[i];
        now[i] += d * (open < 0 ? 0 : 0.11);
        moving += Math.abs(d);
        setWidth(i, now[i]);
      }
      if (moving > 0.004 * n || age < n * 0.05) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && !dead && !still) raf = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      pointer = e.clientX - el.getBoundingClientRect().left;
      wake();
    };
    const out = () => {
      pointer = null;
      wake();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", out);
    el.addEventListener("pointercancel", out);

    let ro: ResizeObserver | undefined;
    document.fonts.load("800 100px Archivo", text).finally(() => {
      if (dead) return;
      measure();
      el.dataset.ready = "";
      let last = el.clientWidth;
      ro = new ResizeObserver(() => {
        if (el.clientWidth === last) return;
        last = el.clientWidth;
        measure();
        wake();
      });
      ro.observe(el);
      wake();
    });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", out);
      el.removeEventListener("pointercancel", out);
    };
  }, [text, delay]);

  return (
    <span ref={line} className={`stretch ${className}`} aria-hidden="true">
      {[...text].map((c, i) => (
        <span key={i}>{c === " " ? "\u00a0" : c}</span>
      ))}
    </span>
  );
};

export default StretchText;
