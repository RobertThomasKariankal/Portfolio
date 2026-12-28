import { type ReactNode, useRef } from "react";
import { otherWork, projects } from "@/content";
import type { SlotName } from "@/gl/bus";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";
import Align from "./Align";
import Slot from "./Slot";
import AegisDemo from "./work/AegisDemo";
import GrammaiDemo from "./work/GrammaiDemo";
import KeyDemo from "./work/KeyDemo";
import RelayDemo from "./work/RelayDemo";

interface Props {
  id: keyof typeof projects;
  slot: SlotName;
  /** How the title and the object share the screen */
  plan: "right" | "wide" | "left" | "ring";
  lamp: "cobalt" | "gold" | "flame" | "emerald";
  demo: ReactNode;
}

const Project = ({ id, slot, plan, lamp, demo }: Props) => {
  const p = projects[id];
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersStill()) return;
      // The voice ring stays centred on its title. The others drift a little
      // slower than the page, so they sit deeper.
      if (plan !== "ring") gsap.fromTo(
        ".slot",
        { yPercent: -9 },
        { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".project-stage", start: "top bottom", end: "bottom top", scrub: true } },
      );
      gsap.from(".console", {
        rotateX: 24,
        y: 90,
        opacity: 0,
        ease: "power2.out",
        scrollTrigger: { trigger: ".console", start: "top 100%", end: "top 62%", scrub: 0.4 },
      });
      gsap.from(".notes li", {
        clipPath: "inset(0 100% 0 0)",
        duration: 1.1,
        stagger: 0.14,
        ease: "power3.inOut",
        scrollTrigger: { trigger: ".notes", start: "top 82%" },
      });
    },
    { scope: root },
  );

  return (
    <article ref={root} id={id} className="project" data-plan={plan} data-lamp={lamp}>
      <div className="project-stage">
        <Slot name={slot} />
        <div className="wrap project-head">
          <Align as="h3" className="mega" end="top 72%">
            {p.title}
          </Align>
          <Align className="project-line" start="top 116%" end="top 88%">{p.line}</Align>
        </div>
      </div>
      <div className="wrap project-body">
        <div className="project-copy">
          <p>{p.body}</p>
          <ul className="notes">
            {p.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="project-built">
            <span>Built with</span> {p.built}
          </p>
          <a className="link" href={p.href} target="_blank" rel="noopener noreferrer">
            {p.title} on GitHub
          </a>
        </div>
        <div className="console">{demo}</div>
      </div>
    </article>
  );
};

const Work = () => (
  <section id="work" className="work" aria-label="Work">
    <Project id="relayboy" slot="lattice" plan="right" lamp="cobalt" demo={<RelayDemo />} />
    <Project id="quantum" slot="rings" plan="wide" lamp="gold" demo={<KeyDemo />} />
    <Project id="aegis" slot="swarm" plan="left" lamp="flame" demo={<AegisDemo />} />
    <Project id="grammai" slot="voice" plan="ring" lamp="emerald" demo={<GrammaiDemo />} />
    <div className="wrap other">
      <Align as="h3" className="title">
        Smaller things, also on GitHub
      </Align>
      <ul className="rows">
        {otherWork.map((o) => (
          <li key={o.name}>
            <a href={o.href} target="_blank" rel="noopener noreferrer">
              <strong>{o.name}</strong>
              <span>{o.detail}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default Work;
