import { useMemo, useRef, useState } from "react";
import { check, type Verdict } from "@/lib/comments";
import { emit } from "@/gl/bus";
import { gsap, prefersStill } from "@/lib/motion";
import { useSeen } from "@/lib/use-seen";

const comments = [
  "The second half gave me chills. Great camera work.",
  "Earn 5000 daily from home, message me now",
  "Full movie free download, link in my bio",
  "Earn 5000 daily from home, message me now!!",
  "You look terrible, stop acting",
  "Who composed the song at 4:12?",
  "Earn 5000 daily from home. Message me now",
];

const labels: Record<Verdict, string> = {
  fine: "Fine",
  bot: "Bot flood",
  piracy: "Piracy link",
  attack: "Personal attack",
};

const AegisDemo = () => {
  const root = useRef<HTMLDivElement>(null);
  const verdicts = useMemo(() => check(comments), []);
  const [seen, setSeen] = useState(0);
  const tween = useRef<gsap.core.Tween>();

  const scan = () => {
    tween.current?.kill();
    if (prefersStill()) return setSeen(comments.length);
    setSeen(0);
    emit("scan");
    const line = root.current!.querySelector<HTMLElement>(".aegis-line")!;
    const list = root.current!.querySelector<HTMLElement>(".aegis-list")!;
    const rows = Array.from(list.querySelectorAll<HTMLElement>("li"));
    tween.current = gsap.fromTo(
      line,
      { y: 0, opacity: 1 },
      {
        y: list.offsetHeight,
        duration: 2.8,
        ease: "none",
        onUpdate() {
          const y = Number(gsap.getProperty(line, "y"));
          setSeen(rows.filter((r) => r.offsetTop + r.offsetHeight * 0.6 < y).length);
        },
        onComplete() {
          setSeen(comments.length);
          gsap.to(line, { opacity: 0, duration: 0.3 });
        },
      },
    );
  };

  useSeen(root, scan);

  const flagged = verdicts.slice(0, seen).filter((v) => v !== "fine").length;

  return (
    <div ref={root} className="aegis">
      <div className="aegis-frame">
        <ul className="aegis-list">
          {comments.map((c, i) => (
            <li key={c} data-verdict={i < seen ? verdicts[i] : undefined}>
              <p>
                <span className="aegis-text">{c}</span>
              </p>
              <span className="aegis-tag">{i < seen ? labels[verdicts[i]] : ""}</span>
            </li>
          ))}
        </ul>
        <div className="aegis-line" aria-hidden="true" />
      </div>
      <div className="demo-foot">
        <button type="button" className="button" onClick={scan}>
          Scan again
        </button>
        <p>
          {flagged} of {comments.length} flagged. Made-up comments, checked with a small version of the rules in Aegis.
        </p>
      </div>
    </div>
  );
};

export default AegisDemo;
