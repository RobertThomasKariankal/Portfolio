import { cv, email } from "@/content";
import Portrait from "./Portrait";
import StretchText from "./StretchText";

const Hero = () => (
  <section id="top" className="hero">
    <div className="wrap hero-grid">
      <Portrait />
      <h1 className="hero-name" aria-label="Robert Thomas">
        <span className="hero-name-line">
          <StretchText text="Robert Thomas" delay={0.35} />
        </span>
        <span className="hero-name-stack">
          <StretchText text="Robert" delay={0.35} />
          <StretchText text="Thomas" delay={0.55} />
        </span>
      </h1>
      <div className="hero-copy">
        <p>
          Final-year computer science student in Kerala, specialising in cybersecurity. I build web apps and the
          encryption underneath them.
        </p>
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
  </section>
);

export default Hero;
