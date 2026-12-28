import { type ElementType, type ReactNode, useRef } from "react";
import { gsap, prefersStill, SplitText, useGSAP } from "@/lib/motion";

interface Props {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  id?: string;
  /** Where on screen the words finish lining up */
  end?: string;
  start?: string;
}

/** Words start scattered in depth and line up as they reach the reader. */
const Align = ({ as: Tag = "p", children, className = "", id, end = "top 58%", start = "top 96%" }: Props) => {
  const el = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersStill() || !el.current) return;
      const split = SplitText.create(el.current, { type: "words", wordsClass: "align-word" });
      const far = Math.min(innerWidth, 1100) / 1100;
      let i = 0;
      const next = (n: number) => () => Math.sin(++i * 12.9898) * n;
      gsap.from(split.words, {
        x: next(120 * far),
        y: next(90 * far),
        z: next(420),
        rotateY: next(75),
        rotateX: next(35),
        opacity: 0,
        ease: "power2.out",
        stagger: { amount: 0.35 },
        scrollTrigger: { trigger: el.current, start, end, scrub: 0.5 },
      });
    },
    { scope: el },
  );

  return (
    <Tag ref={el} id={id} className={`align ${className}`}>
      {children}
    </Tag>
  );
};

export default Align;
