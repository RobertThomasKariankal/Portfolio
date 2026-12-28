import { useRef } from "react";
import { experience } from "@/content";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";

const Experience = () => {
  const root = useRef<HTMLElement>(null);

  // A line runs down the list. Each stroke is loose until the line reaches it.
  useGSAP(
    () => {
      if (prefersStill()) return;
      gsap.fromTo(
        ".path-line",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".path", start: "top 65%", end: "bottom 65%", scrub: true } },
      );
      gsap.utils.toArray<HTMLElement>(".path li").forEach((li, i) => {
        const stroke = li.querySelector(".path-stroke");
        gsap.fromTo(
          stroke,
          { rotate: (i % 2 ? -1 : 1) * 135, scaleX: 0.45 },
          {
            rotate: 0,
            scaleX: 1,
            duration: 0.9,
            ease: "elastic.out(1, 0.45)",
            scrollTrigger: { trigger: li, start: "top 65%", toggleActions: "play none none reverse" },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="experience" className="experience" aria-labelledby="experience-title">
      <div className="wrap">
        <h2 id="experience-title">Experience and study</h2>
        <div className="path">
          <span className="path-line" aria-hidden="true" />
          <ol>
          {experience.map((e) => (
            <li key={e.what}>
              <i className="path-stroke" aria-hidden="true" />
              <p className="path-when">{e.when}</p>
              <div>
                <h3>{e.what}</h3>
                <p className="path-where">{e.where}</p>
                <p>{e.detail}</p>
              </div>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Experience;
