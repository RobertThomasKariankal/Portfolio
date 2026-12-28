import { useRef } from "react";
import { cv, email, hero, question, statement } from "@/content";
import { view } from "@/gl/bus";
import { gsap, prefersStill, ScrollTrigger, useGSAP } from "@/lib/motion";
import Align from "./Align";

/** Portrait and name, then one long camera move to the question */
const Opening = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => (view.opening = s.progress),
        onRefresh: (s) => (view.opening = s.progress),
        onLeave: () => (view.opening = 1),
      });
      if (prefersStill()) {
        gsap.to(".hero-copy", { autoAlpha: 0, duration: 0, scrollTrigger: { trigger: root.current, start: () => innerHeight * 0.4, toggleActions: "play none none reverse" } });
        return;
      }
      gsap.from(".hero-copy > *", { opacity: 0, y: 24, duration: 1.2, stagger: 0.12, delay: 0.5, ease: "power3.out" });
      gsap.to(".hero-copy", {
        autoAlpha: 0,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: () => innerHeight * 0.04, end: () => innerHeight * 0.32, scrub: true },
      });
    },
    { scope: root },
  );

  return (
    <>
      <section ref={root} id="top" className="opening">
        <div className="opening-hold">
          <h1 className="flat-name">Robert Thomas</h1>
          <img className="flat-photo" src="/portrait.webp" alt="" width={1024} height={1076} loading="lazy" />
          <div className="hero-copy">
            <p className="hero-line">{hero.line}</p>
            <div className="hero-side">
              <p>{hero.about}</p>
              <div className="actions">
                <a className="button" href="#work">
                  See my work
                </a>
                <a className="button button-line" href={`mailto:${email}`}>
                  Email me
                </a>
                <a className="link" href={cv} download>
                  Download CV
                </a>
              </div>
            </div>
          </div>
        </div>
        <p className="flat-question">{question}</p>
      </section>
      <section className="statement">
        <div className="wrap">
          <Align className="statement-lead">{statement[0]}</Align>
          <Align className="statement-body">{statement[1]}</Align>
        </div>
      </section>
    </>
  );
};

export default Opening;
