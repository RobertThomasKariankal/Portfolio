import { useRef, useState } from "react";
import { type Bit, photonAngle, type Photon, type Run, runBB84 } from "@/lib/bb84";
import { emit } from "@/gl/bus";
import { gsap, prefersStill } from "@/lib/motion";
import { useSeen } from "@/lib/use-seen";

const COUNT = 32;

const Stroke = ({ bit, basis, className = "" }: { bit: Bit; basis: Bit; className?: string }) => (
  <i className={`photon ${className}`} data-basis={basis} style={{ transform: `rotate(${photonAngle(bit, basis)}deg)` }} />
);

const Column = ({ p, eve }: { p: Photon; eve: boolean }) => (
  <div className="qk-col" data-kept={p.kept || undefined} data-wrong={p.wrong || undefined}>
    <span className="qk-cell">
      <Stroke bit={p.bit} basis={p.basis} className="from-alice" />
    </span>
    {eve && (
      <span className="qk-cell">
        <Stroke bit={p.eveBit!} basis={p.eveBasis!} className="from-eve" />
      </span>
    )}
    <span className="qk-cell">
      <Stroke bit={p.bobBit} basis={p.bobBasis} className="from-bob" />
    </span>
    <span className="qk-cell qk-bit">{p.kept ? p.bobBit : ""}</span>
  </div>
);

const verdict = (run: Run, eve: boolean) => {
  if (!eve) return "Every bit they compare matches, so nobody was listening. The key is safe to use.";
  if (run.wrong === 0) return "Eve got lucky and left no trace this time. With more photons she couldn't.";
  return "Bits that should match don't. Someone was listening, so they throw this key away.";
};

const KeyDemo = () => {
  const root = useRef<HTMLDivElement>(null);
  const [eve, setEve] = useState(false);
  const [run, setRun] = useState<Run>(() => runBB84(COUNT, false));
  const [done, setDone] = useState(false);
  const tl = useRef<gsap.core.Timeline>();

  const send = (withEve: boolean) => {
    tl.current?.kill();
    setEve(withEve);
    emit("eve", withEve);
    emit("photons");
    setRun(runBB84(COUNT, withEve));
    if (prefersStill()) return setDone(true);
    setDone(false);
    // Wait for React to draw the new photons before moving them
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!root.current) return;
        const q = gsap.utils.selector(root.current);
        const each = 0.035;
        const t = (tl.current = gsap.timeline({ onComplete: () => setDone(true) }));
        const fall = (sel: string, at: number, back: number) =>
          t.fromTo(
            q(sel),
            { yPercent: back, rotate: () => Math.random() * 720 - 360, opacity: 0 },
            { yPercent: 0, rotate: (i, el) => el.dataset.rest, opacity: 1, duration: 0.55, ease: "back.out(1.6)", stagger: each },
            at,
          );
        q(".photon").forEach((el) => (el.dataset.rest ??= el.style.transform.replace(/[^-\d.]/g, "")));
        fall(".from-alice", 0, 0);
        if (withEve) fall(".from-eve", 0.45, -260);
        fall(".from-bob", withEve ? 0.95 : 0.5, -260);
        t.fromTo(q(".qk-bit"), { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.3, stagger: each }, withEve ? 1.35 : 0.9);
      }),
    );
  };

  useSeen(root, () => send(false));

  const rate = run.kept ? Math.round((run.wrong / run.kept) * 100) : 0;

  return (
    <div ref={root} className="qk">
      <div className="qk-board" data-eve={eve || undefined} aria-hidden="true">
        <div className="qk-labels">
          <span>Alice sends</span>
          {eve && <span>Eve reads</span>}
          <span>Bob reads</span>
          <span>Key</span>
        </div>
        <div className="qk-train" key={run.photons.map((p) => p.bit).join("") + eve}>
          {run.photons.map((p, i) => (
            <Column key={i} p={p} eve={eve} />
          ))}
        </div>
      </div>
      <div className="qk-controls">
        <button type="button" className="button" onClick={() => send(eve)}>
          Send {COUNT} photons
        </button>
        <label className="switch">
          <input type="checkbox" role="switch" checked={eve} onChange={(e) => send(e.target.checked)} />
          <span>Let Eve listen in</span>
        </label>
      </div>
      <p className="qk-result" aria-live="polite" data-done={done || undefined}>
        <strong>
          {run.wrong} of {run.kept} key bits wrong ({rate}%).
        </strong>{" "}
        {verdict(run, eve)}
      </p>
    </div>
  );
};

export default KeyDemo;
