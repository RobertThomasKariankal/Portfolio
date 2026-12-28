import { useEffect, useMemo, useRef } from "react";
import { certificates } from "@/content";
import { rosette } from "@/lib/guilloche";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";
import Align from "./Align";

const Card = ({ c, i }: { c: (typeof certificates)[number]; i: number }) => {
  const lines = useMemo(() => rosette(c.name), [c.name]);
  return (
    <li className="card" style={{ "--n": i - (certificates.length - 1) / 2 } as React.CSSProperties}>
      <div className="card-face">
        <svg viewBox="0 0 300 300" aria-hidden="true">
          {lines.map((d, k) => (
            <path key={k} d={d} />
          ))}
        </svg>
        <div className="card-foil" aria-hidden="true" />
        <div className="card-text">
          <h3>{c.name}</h3>
          <p>{c.from}</p>
          <p className="card-foot">
            <span>{c.year}</span>
            {c.href && (
              <a href={c.href} target="_blank" rel="noopener noreferrer" aria-label={`See the certificate for ${c.name}`}>
                See certificate
              </a>
            )}
          </p>
        </div>
        <div className="card-glare" aria-hidden="true" />
      </div>
    </li>
  );
};

const Certificates = () => {
  const root = useRef<HTMLElement>(null);

  // Tilt towards the pointer. On a phone, swiping the row tilts them instead.
  useEffect(() => {
    const cards = Array.from(root.current!.querySelectorAll<HTMLElement>(".card"));
    const row = root.current!.querySelector<HTMLElement>(".cards")!;
    const set = (el: HTMLElement, x: number, y: number) => {
      el.style.setProperty("--x", x.toFixed(3));
      el.style.setProperty("--y", y.toFixed(3));
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || prefersStill()) return;
      for (const el of cards) {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        set(el, Math.max(-0.8, Math.min(1.8, x)), Math.max(-0.4, Math.min(1.4, y)));
      }
    };
    const slide = () => {
      if (matchMedia("(hover: hover)").matches) return;
      for (const el of cards) {
        const r = el.getBoundingClientRect();
        const off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
        set(el, 0.5 - off * 0.9, 0.5 + (r.top + r.height / 2 - innerHeight / 2) / innerHeight);
      }
    };
    slide();
    root.current!.addEventListener("pointermove", move);
    row.addEventListener("scroll", slide, { passive: true });
    addEventListener("scroll", slide, { passive: true });
    const host = root.current!;
    return () => {
      host.removeEventListener("pointermove", move);
      row.removeEventListener("scroll", slide);
      removeEventListener("scroll", slide);
    };
  }, []);

  useGSAP(
    () => {
      if (prefersStill()) return;
      // Dealt out from a single stack
      gsap.from(".card", {
        x: (_, el: HTMLElement) => root.current!.querySelector(".cards")!.clientWidth / 2 - el.offsetLeft - el.offsetWidth / 2,
        y: 140,
        rotateZ: (i) => (i - 2.5) * 5,
        rotateY: 70,
        opacity: 0,
        ease: "power2.out",
        stagger: 0.06,
        scrollTrigger: { trigger: ".cards", start: "top 98%", end: "top 45%", scrub: 0.5 },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="certificates" className="certificates" aria-labelledby="certificates-title">
      <div className="wrap">
        <Align as="h2" id="certificates-title" className="title">
          Certificates
        </Align>
      </div>
      <ul className="cards" tabIndex={0} aria-label="Certificates, scrolls sideways">
        {certificates.map((c, i) => (
          <Card key={c.name} c={c} i={i} />
        ))}
      </ul>
    </section>
  );
};

export default Certificates;
