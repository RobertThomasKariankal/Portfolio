import { useRef, useState } from "react";
import { experience } from "@/content";
import { ScrollTrigger, useGSAP } from "@/lib/motion";
import Align from "./Align";

const Wheel = ({ digit }: { digit: number }) => (
  <span className="wheel">
    <span style={{ transform: `translateY(${digit * -10}%)` }}>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i}>{i}</i>
      ))}
    </span>
  </span>
);

const Experience = () => {
  const root = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);

  useGSAP(
    () => {
      root.current!.querySelectorAll<HTMLElement>(".job").forEach((el, i) =>
        ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onToggle: (s) => s.isActive && setAt(i) }),
      );
    },
    { scope: root },
  );

  const year = String(experience[at].year);

  return (
    <section ref={root} id="experience" className="experience" aria-labelledby="experience-title">
      <div className="wrap">
        <Align as="h2" id="experience-title" className="title">
          Experience and study
        </Align>
        <div className="years">
          <div className="year" aria-hidden="true">
            {[...year].map((d, i) => (
              <Wheel key={i} digit={Number(d)} />
            ))}
          </div>
          <ol>
            {experience.map((e, i) => (
              <li key={e.what} className="job" data-on={i === at || undefined}>
                <p className="job-when">{e.when}</p>
                <h3>{e.what}</h3>
                <p className="job-where">{e.where}</p>
                <p>{e.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Experience;
