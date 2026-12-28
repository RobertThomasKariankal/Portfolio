import { type ReactNode, useEffect, useRef, useState } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import Backdrop from "./components/Backdrop";
import Certificates from "./components/Certificates";
import Contact from "./components/Contact";
import Experience from "./components/Experience";
import Header from "./components/Header";
import Opening from "./components/Opening";
import Skills from "./components/Skills";
import Work from "./components/Work";
import { view } from "./gl/bus";
import { prefersStill, ScrollTrigger } from "./lib/motion";

const KeepInStep = () => {
  useLenis(ScrollTrigger.update);
  return null;
};

/** Smooth scrolling with a mouse. Touch screens keep their own scrolling. */
const Scroll = ({ children }: { children: ReactNode }) => {
  const [smooth] = useState(() => !prefersStill() && window.matchMedia("(pointer: fine)").matches);
  if (!smooth) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.09, anchors: true }}>
      <KeepInStep />
      {children}
    </ReactLenis>
  );
};

/** Panel edges catch the light from the pointer, or from the middle of the screen on a phone */
const useEdgeLight = () =>
  useEffect(() => {
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    let raf = 0;
    const paint = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>(".console").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        el.style.setProperty("--mx", `${x - r.left}px`);
        el.style.setProperty("--my", `${y - r.top}px`);
      });
    };
    const ask = () => (raf ||= requestAnimationFrame(paint));
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      ask();
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("scroll", ask);
    };
  }, []);

const App = () => {
  const lit = useRef<HTMLDivElement>(null);
  useEdgeLight();

  useEffect(() => {
    const el = lit.current!;
    view.lit.add(el);
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => void view.lit.delete(el);
  }, []);

  return (
    <Scroll>
      <a className="skip" href="#work">
        Skip to my work
      </a>
      <Backdrop />
      <Header />
      <main>
        <Opening />
        <Work />
        <div ref={lit} className="lit">
          <Skills />
          <Experience />
        </div>
        <Certificates />
        <Contact />
      </main>
      <footer className="footer wrap">
        <p>© {new Date().getFullYear()} Robert Thomas</p>
        <a className="link" href="#top">
          Back to top
        </a>
      </footer>
    </Scroll>
  );
};

export default App;
