import { useEffect, useRef, useState } from "react";
import { emit } from "@/gl/bus";
import { gsap, prefersStill } from "@/lib/motion";
import { useSeen } from "@/lib/use-seen";

type Part = string | [wrong: string, right: string];

const sentences: Part[][] = [
  ["Yesterday I", ["go", "went"], "to Kochi for", ["a", "an"], "interview."],
  ["She", ["don't", "doesn't"], "know who", ["send", "sent"], "the message."],
  ["I am working on this project", ["since", "for"], "two months."],
];

const BARS = 44;

const GrammaiDemo = () => {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const tl = useRef<gsap.core.Timeline>();

  useSeen(root, () => setLive(true));

  useEffect(() => {
    if (!live || prefersStill() || !root.current) return;
    const q = gsap.utils.selector(root.current);
    const words = q(".gr-word");
    const speak = words.length * 0.24;
    emit("speak", speak);
    const t = (tl.current = gsap.timeline());
    t.set(q(".gr-fix"), { width: 0, opacity: 0 })
      .set(q(".gr-strike"), { scaleX: 0 })
      .fromTo(words, { opacity: 0.12 }, { opacity: 1, duration: 0.2, stagger: 0.24, ease: "none" }, 0)
      .to(
        q(".gr-wave i"),
        {
          keyframes: { scaleY: () => [0.12, 0.3 + Math.random() * 0.7, 0.2, 0.3 + Math.random() * 0.7, 0.12] },
          duration: speak,
          stagger: { each: 0.012, from: "center" },
          ease: "sine.inOut",
        },
        0,
      );
    q(".gr-swap").forEach((el, i) => {
      const s = gsap.utils.selector(el);
      const start = speak + 0.35 + i * 0.75;
      t.to(s(".gr-strike"), { scaleX: 1, duration: 0.3, ease: "power2.inOut" }, start)
        .to(s(".gr-was"), { opacity: 0.5, duration: 0.3 }, start)
        .to(s(".gr-fix"), { width: "auto", opacity: 1, duration: 0.45, ease: "back.out(1.7)" }, start + 0.25);
    });
    return () => {
      t.kill();
    };
  }, [at, live]);

  const parts = sentences[at];

  return (
    <div ref={root} className="gr">
      <div className="gr-wave" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <p className="gr-sentence" key={at} aria-live="polite">
        {parts.map((p, i) =>
          typeof p === "string" ? (
            p.split(" ").map((w, j) => (
              <span key={`${i}-${j}`} className="gr-word">
                {w}{" "}
              </span>
            ))
          ) : (
            <span key={i} className="gr-word gr-swap">
              <del className="gr-was">
                {p[0]}
                <i className="gr-strike" />
              </del>{" "}
              <ins className="gr-fix">{p[1]}</ins>{" "}
            </span>
          ),
        )}
      </p>
      <div className="demo-foot">
        <button type="button" className="button" onClick={() => setAt((at + 1) % sentences.length)}>
          Next sentence
        </button>
        <p>Example sentences. The real app listens through your microphone.</p>
      </div>
    </div>
  );
};

export default GrammaiDemo;
