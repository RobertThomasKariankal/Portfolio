import { type ReactNode, useRef } from "react";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";

interface Props {
  id: string;
  title: string;
  tone: "green" | "pink" | "mint" | "plain";
  /** Which side the diagonal edge starts from */
  lean: "left" | "right";
  children: ReactNode;
  built: string;
  href: string;
  linkText: string;
  demo: ReactNode;
}

/** One project, full width. Its top edge comes in on a diagonal and lies flat once it arrives. */
const Stage = ({ id, title, tone, lean, children, built, href, linkText, demo }: Props) => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersStill()) return;
      gsap.fromTo(
        root.current,
        { "--cut": 1 },
        { "--cut": 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top 95%", end: "top 15%", scrub: true } },
      );
      gsap.from(
        ".stage-title",
        {
          fontStretch: "62%",
          ease: "none",
          scrollTrigger: { trigger: ".stage-title", start: "top 95%", end: "top 40%", scrub: 0.3 },
        },
      );
    },
    { scope: root },
  );

  return (
    <article ref={root} id={id} className="stage" data-tone={tone} data-lean={lean}>
      <div className="wrap stage-grid">
        <h3 className="stage-title">{title}</h3>
        <div className="stage-copy">
          {children}
          <dl>
            <dt>Built with</dt>
            <dd>{built}</dd>
          </dl>
          <a className="link" href={href} target="_blank" rel="noopener noreferrer">
            {linkText}
          </a>
        </div>
        <div className="stage-demo">{demo}</div>
      </div>
    </article>
  );
};

export default Stage;
