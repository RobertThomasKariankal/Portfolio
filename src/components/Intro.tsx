import { useRef } from "react";
import { facts, intro } from "@/content";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";

const Intro = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersStill()) return;
      gsap.fromTo(
        ".intro-text span",
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: { trigger: ".intro-text", start: "top 82%", end: "bottom 45%", scrub: 0.3 },
        },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className="intro">
      <div className="wrap">
        <p className="intro-text">
          {intro.split(" ").map((w, i) => (
            <span key={i}>{w} </span>
          ))}
        </p>
        <dl className="facts">
          {facts.map((f) => (
            <div key={f.term}>
              <dt>{f.term}</dt>
              <dd>{f.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default Intro;
