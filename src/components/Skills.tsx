import { useEffect, useMemo, useRef, useState } from "react";
import { alsoKnow, skills, type WireId, wires } from "@/content";
import { prefersStill } from "@/lib/motion";
import Align from "./Align";

type Pick = { kind: "wire"; id: WireId } | { kind: "skill"; id: string } | null;

/** Projects on the left, skills on the right, and a wire for every place a skill was used. */
const Skills = () => {
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pick, setPick] = useState<Pick>(null);
  const [touched, setTouched] = useState(false);
  const live = useRef<Pick>(null);
  live.current = pick;

  const links = useMemo(() => skills.flatMap((s) => s.used.map((w) => ({ wire: w, skill: s.name }))), []);
  const lit = (l: { wire: string; skill: string }, p: Pick) => !p || (p.kind === "wire" ? l.wire === p.id : l.skill === p.id);
  const onWire = (id: WireId) => !pick || (pick.kind === "wire" ? pick.id === id : links.some((l) => l.skill === pick.id && l.wire === id));
  const onSkill = (name: string) => !pick || (pick.kind === "skill" ? pick.id === name : links.some((l) => l.skill === name && l.wire === pick.id));

  // Until someone takes over, show each project in turn
  useEffect(() => {
    if (touched || prefersStill()) return;
    let i = -1;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) timer = window.setInterval(() => setPick({ kind: "wire", id: wires[++i % wires.length].id }), 2400);
      },
      { threshold: 0.35 },
    );
    io.observe(board.current!);
    return () => {
      clearInterval(timer);
      io.disconnect();
    };
  }, [touched]);

  useEffect(() => {
    const el = canvas.current!;
    const box = board.current!;
    const ctx = el.getContext("2d")!;
    const still = prefersStill();
    const colour = Object.fromEntries(wires.map((w) => [w.id, w.colour]));
    let lines: { wire: string; skill: string; a: number[]; b: number[]; on: number; phase: number }[] = [];
    let raf = 0;
    let shown = false;
    let grow = still ? 1 : 0;
    let last = 0;

    const measure = () => {
      const o = box.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(o.width * dpr);
      el.height = Math.round(o.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const seen: Record<string, number> = {};
      const total: Record<string, number> = {};
      links.forEach((l) => (total[l.wire] = (total[l.wire] ?? 0) + 1));
      const spot = (sel: string) => box.querySelector(sel)!.getBoundingClientRect();
      lines = links.map((l, i) => {
        const from = spot(`[data-wire="${l.wire}"]`);
        const to = spot(`[data-skill="${l.skill}"]`);
        const k = (seen[l.wire] = (seen[l.wire] ?? 0) + 1);
        // Wires leave each project side by side, like a ribbon cable
        const fan = ((k - 0.5) / total[l.wire] - 0.5) * Math.min(from.height * 0.75, total[l.wire] * 3.2);
        return {
          ...l,
          a: [from.right - o.left + 10, from.top + from.height / 2 - o.top + fan],
          b: [to.left - o.left - 10, to.top + to.height / 2 - o.top],
          on: 1,
          phase: (i * 0.618) % 1,
        };
      });
    };

    const at = (l: (typeof lines)[number], t: number) => {
      const [x0, y0] = l.a;
      const [x3, y3] = l.b;
      const bend = (x3 - x0) * 0.52;
      const u = 1 - t;
      const c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      return [c[0] * x0 + c[1] * (x0 + bend) + c[2] * (x3 - bend) + c[3] * x3, c[0] * y0 + c[1] * y0 + c[2] * y3 + c[3] * y3];
    };

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000 || 0, 0.05);
      last = now;
      if (!still) grow = Math.min(1, grow + dt / 1.6);
      const open = 1 - Math.pow(1 - grow, 3);
      ctx.clearRect(0, 0, el.width, el.height);
      const p = live.current;
      for (const l of lines) {
        const want = lit(l, p) ? 1 : 0;
        l.on += (want - l.on) * (still ? 1 : Math.min(1, dt * 9));
        ctx.strokeStyle = colour[l.wire];
        ctx.globalAlpha = 0.1 + l.on * 0.8;
        ctx.lineWidth = 1 + l.on * (p ? 1.3 : 0.5);
        ctx.beginPath();
        const n = 34;
        for (let i = 0; i <= n * open; i++) {
          const [x, y] = at(l, i / n);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
        if (still || grow < 1 || l.on < 0.3) continue;
        // A pulse runs down each live wire
        const head = ((now / 1000) * 0.42 + l.phase) % 1.25;
        for (let k = 0; k < 9; k++) {
          const t = head - k * 0.012;
          if (t < 0 || t > 1) continue;
          const [x, y] = at(l, t);
          ctx.globalAlpha = l.on * (1 - k / 9);
          ctx.fillStyle = colour[l.wire];
          ctx.beginPath();
          ctx.arc(x, y, (p ? 4.2 : 3) * (1 - k / 11), 0, 7);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (shown && !still) raf = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      if (shown) wake();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    ro.observe(box);
    document.fonts.ready.then(() => {
      measure();
      wake();
    });
    const again = () => still && wake();
    box.addEventListener("click", again);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      box.removeEventListener("click", again);
    };
  }, [links]);

  const choose = (p: Pick) => {
    setTouched(true);
    setPick((now) => (now && p && now.kind === p.kind && now.id === p.id ? null : p));
  };
  const hover = (p: Pick) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    setTouched(true);
    setPick(p);
  };

  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <Align as="h2" id="skills-title" className="title">
          Every skill here is wired to something I made with it
        </Align>
        <p className="skills-hint">Pick a project or a skill to follow its wires.</p>
        <div ref={board} className="board" onPointerLeave={(e) => e.pointerType === "mouse" && setPick(null)}>
          <canvas ref={canvas} aria-hidden="true" />
          <ul className="board-wires">
            {wires.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  data-wire={w.id}
                  data-off={onWire(w.id) ? undefined : ""}
                  aria-pressed={pick?.kind === "wire" && pick.id === w.id}
                  style={{ "--wire": w.colour } as React.CSSProperties}
                  onPointerEnter={hover({ kind: "wire", id: w.id })}
                  onClick={() => choose({ kind: "wire", id: w.id })}
                >
                  {w.label}
                </button>
              </li>
            ))}
          </ul>
          <ul className="board-skills">
            {skills.map((s) => (
              <li key={s.name}>
                <button
                  type="button"
                  data-skill={s.name}
                  data-off={onSkill(s.name) ? undefined : ""}
                  aria-pressed={pick?.kind === "skill" && pick.id === s.name}
                  onPointerEnter={hover({ kind: "skill", id: s.name })}
                  onClick={() => choose({ kind: "skill", id: s.name })}
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="skills-more">{alsoKnow}</p>
      </div>
    </section>
  );
};

export default Skills;
